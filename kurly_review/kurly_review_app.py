"""
컬리 상품 후기 감성 분석기 (PyQt6 + Pandas + Matplotlib)

- 컬리 상품 페이지 URL(또는 상품번호)을 입력하면 공개 후기 API로 후기를 수집합니다.
- 한국어 감성 사전(키워드 + 부정어 처리)으로 각 후기를 긍정/부정/중립으로 분류합니다.
- Pandas로 집계한 결과를 Matplotlib 도넛차트·일자별 추이·키워드 TOP 차트로 보여줍니다.
- 결과를 엑셀(시트별 요약·차트 포함) 또는 CSV로 저장할 수 있습니다.

실행:  python kurly_review_app.py
필요 패키지:  pip install PyQt6 pandas matplotlib requests openpyxl
"""

import re
import sys
import time

import matplotlib
import pandas as pd
import requests

matplotlib.use("QtAgg")
from matplotlib import font_manager, rcParams
from matplotlib.backends.backend_qtagg import FigureCanvasQTAgg as FigureCanvas
from matplotlib.figure import Figure
from matplotlib.ticker import MaxNLocator
from PyQt6.QtCore import Qt, QThread, pyqtSignal
from PyQt6.QtGui import QColor, QFont
from PyQt6.QtWidgets import (
    QApplication, QComboBox, QFileDialog, QFrame, QGraphicsDropShadowEffect,
    QHBoxLayout, QHeaderView, QLabel, QLineEdit, QMainWindow, QMessageBox,
    QProgressBar, QPushButton, QSpinBox, QSplitter, QTableWidget,
    QTableWidgetItem, QTabWidget, QVBoxLayout, QWidget,
)

# ---------------------------------------------------------------------------
# 한글 폰트 설정 (Windows: 맑은 고딕, macOS: AppleGothic, Linux: 나눔고딕)
# ---------------------------------------------------------------------------
for _font in ("Malgun Gothic", "AppleGothic", "NanumGothic", "Noto Sans CJK KR"):
    if any(f.name == _font for f in font_manager.fontManager.ttflist):
        rcParams["font.family"] = _font
        break
rcParams["axes.unicode_minus"] = False

DEFAULT_URL = "https://www.kurly.com/goods/5048681?collectionCode=26holiday-823"
API_URL = "https://api.kurly.com/product-review/v4/contents-products/{no}/reviews"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                  "(KHTML, like Gecko) Chrome/120.0 Safari/537.36",
    "Referer": "https://www.kurly.com/",
    "Accept": "application/json",
}

# ---------------------------------------------------------------------------
# 감성 사전
# ---------------------------------------------------------------------------
POSITIVE_WORDS = [
    "맛있", "맛나", "존맛", "꿀맛", "최고", "좋아", "좋았", "좋고", "좋네", "좋은", "좋음",
    "만족", "추천", "재구매", "또 구매", "또 살", "또 시킬", "쟁여", "강추",
    "훌륭", "대박", "감동", "든든", "푸짐", "넉넉", "고소", "바삭", "쫄깃", "촉촉",
    "부드럽", "달달", "달콤", "풍미", "진하", "향긋", "신선", "간편", "편리", "편해",
    "가성비", "저렴", "괜찮", "사랑", "행복", "인생", "완벽", "짱", "굿", "최애",
    "잘 먹", "잘먹", "인기", "딱!", "딱이", "딱 좋", "딱좋", "엄지", "😋", "👍", "❤", "♥",
]
NEGATIVE_WORDS = [
    "별로", "실망", "아쉽", "아쉬", "맛없", "맛이 없", "비싸", "짜요", "너무 짜", "짜서",
    "느끼", "질기", "딱딱", "눅눅", "퍽퍽", "비린", "냄새", "탔", "타서", "불편",
    "작아", "작고", "적어", "적고", "얇", "부족", "최악", "후회", "다시는", "안 살",
    "안살", "재구매 안", "재구매는 안", "환불", "반품", "교환", "곰팡이", "이물", "평범", "불량", "깨져", "녹아",
    "애매", "그저 그", "그냥 그", "soso", "쏘쏘", "글쎄", "싱거", "밍밍", "과하",
    "달기만", "너무 달", "엉망", "형편없", "버렸", "실패", "😢", "😭", "👎",
]
# 긍정 표현 뒤에 붙으면 의미를 뒤집는 부정어 (예: "맛있지 않", "좋지 않")
NEGATION_SUFFIX = re.compile(r"^\S{0,3}\s?(지\s?않|진\s?않|지\s?못|진\s?못|않|못)")
# 부정 표현이 '없다'로 끝나 긍정이 되는 경우 (예: "아쉬운 점은 없", "비린내 없")
NEGATIVE_CANCEL = re.compile(r"^\S{0,6}\s?\S{0,3}\s?(없|안 나|안나)")
# 역접 접속사 뒤의 문장에 더 큰 가중치
CONTRAST = re.compile(r"(근데|그런데|하지만|그러나|그치만|다만|는데)")


def _count(text: str, words: list[str], negation: re.Pattern) -> float:
    score = 0.0
    for w in words:
        for m in re.finditer(re.escape(w), text):
            tail = text[m.end(): m.end() + 10]
            if negation.match(tail):
                score -= 1.0  # 뒤집힌 표현
            else:
                score += 1.0
    return score


def sentiment_score(text: str) -> float:
    """후기 한 건의 감성 점수 (양수=긍정, 음수=부정)."""
    text = str(text).lower()
    parts = CONTRAST.split(text)
    total = 0.0
    weight = 1.0
    for part in parts:
        if CONTRAST.fullmatch(part or ""):
            weight = 1.5  # 역접 뒤 내용이 핵심인 경우가 많음
            continue
        pos = _count(part, POSITIVE_WORDS, NEGATION_SUFFIX)
        neg = _count(part, NEGATIVE_WORDS, NEGATIVE_CANCEL)
        total += weight * (pos - 1.2 * neg)
    return round(total, 2)


def label_of(score: float) -> str:
    if score > 0:
        return "긍정"
    if score < 0:
        return "부정"
    return "중립"


# ---------------------------------------------------------------------------
# 수집
# ---------------------------------------------------------------------------
def parse_product_no(text: str) -> str | None:
    text = text.strip()
    if text.isdigit():
        return text
    m = re.search(r"/goods/(\d+)", text)
    return m.group(1) if m else None


class CrawlWorker(QThread):
    progress = pyqtSignal(int, int)           # (수집 수, 목표 수)
    finished_ok = pyqtSignal(object)          # DataFrame
    failed = pyqtSignal(str)

    def __init__(self, product_no: str, target: int, sort_type: str):
        super().__init__()
        self.product_no = product_no
        self.target = target
        self.sort_type = sort_type

    def run(self):
        rows, after = [], None
        url = API_URL.format(no=self.product_no)
        try:
            with requests.Session() as s:
                s.headers.update(HEADERS)
                while len(rows) < self.target:
                    params = {
                        "sortType": self.sort_type,
                        "size": min(50, self.target - len(rows)),
                        "onlyImage": "false",
                    }
                    if after:
                        params["after"] = after
                    r = s.get(url, params=params, timeout=10)
                    r.raise_for_status()
                    data = r.json().get("data") or {}
                    reviews = data.get("reviews") or []
                    if not reviews:
                        break
                    for rv in reviews:
                        rows.append({
                            "번호": rv.get("no"),
                            "작성자": rv.get("ownerName"),
                            "등급": rv.get("ownerGrade"),
                            "작성일": (rv.get("registeredAt") or "")[:10],
                            "상품명": rv.get("dealProductName"),
                            "도움돼요": rv.get("likeCount", 0),
                            "내용": (rv.get("contents") or "").strip(),
                        })
                    self.progress.emit(len(rows), self.target)
                    after = (data.get("nextCursor") or {}).get("after")
                    if not after:
                        break
                    time.sleep(0.3)  # 서버 부담을 줄이기 위한 간격
        except Exception as e:  # noqa: BLE001
            if not rows:
                self.failed.emit(f"후기 수집 실패: {e}")
                return
        df = pd.DataFrame(rows[: self.target]).drop_duplicates("번호")
        self.finished_ok.emit(df)


def keyword_hits(texts: pd.Series, words: list[str], top: int = 8) -> pd.Series:
    """사전 단어별 등장 후기 수 (상위 top개)."""
    low = texts.str.lower()
    hits = {w: int(low.str.contains(re.escape(w)).sum()) for w in words}
    s = pd.Series(hits)
    return s[s > 0].sort_values(ascending=False).head(top)


# ---------------------------------------------------------------------------
# 엑셀 저장
# ---------------------------------------------------------------------------
def export_excel(df: pd.DataFrame, path: str, product_no: str = "") -> None:
    """후기 목록·감성 요약·일자별 추이·키워드를 시트로 나누고 차트까지 넣어 저장."""
    from openpyxl.chart import BarChart, PieChart, Reference
    from openpyxl.chart.label import DataLabelList
    from openpyxl.chart.series import DataPoint
    from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
    from openpyxl.utils import get_column_letter

    summary = (df["감성"].value_counts()
               .reindex(["긍정", "부정", "중립"], fill_value=0)
               .rename_axis("감성").reset_index(name="건수"))
    summary["비율(%)"] = (summary["건수"] / summary["건수"].sum() * 100).round(1)
    summary["평균 점수"] = summary["감성"].map(df.groupby("감성")["점수"].mean().round(2)).fillna(0)
    summary["평균 글자수"] = summary["감성"].map(df.groupby("감성")["글자수"].mean().round(1)).fillna(0)

    daily = (pd.crosstab(df["작성일"], df["감성"])
             .reindex(columns=["긍정", "부정", "중립"], fill_value=0)
             .sort_index().reset_index())

    pos_kw = keyword_hits(df["내용"], POSITIVE_WORDS, 15).rename_axis("긍정 키워드").reset_index(name="후기 수")
    neg_kw = keyword_hits(df["내용"], NEGATIVE_WORDS, 15).rename_axis("부정 키워드").reset_index(name="후기 수")

    cols = ["감성", "점수", "작성일", "작성자", "등급", "도움돼요", "글자수", "상품명", "내용", "번호"]
    reviews = df[[c for c in cols if c in df.columns]]

    header_fill = PatternFill("solid", fgColor="5F0080")
    header_font = Font(bold=True, color="FFFFFF")
    thin = Side(style="thin", color="DDDDDD")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)
    label_fill = {"긍정": "DCEBFF", "부정": "FFE0E0", "중립": "EDEFF3"}

    def style_sheet(ws, widths):
        for c in ws[1]:
            c.fill, c.font = header_fill, header_font
            c.alignment = Alignment(horizontal="center", vertical="center")
        for row in ws.iter_rows(min_row=1, max_row=ws.max_row, max_col=ws.max_column):
            for c in row:
                c.border = border
        for i, w in enumerate(widths, 1):
            ws.column_dimensions[get_column_letter(i)].width = w
        ws.freeze_panes = "A2"
        ws.row_dimensions[1].height = 22

    with pd.ExcelWriter(path, engine="openpyxl") as xw:
        summary.to_excel(xw, sheet_name="감성요약", index=False)
        reviews.to_excel(xw, sheet_name="후기목록", index=False)
        daily.to_excel(xw, sheet_name="일자별추이", index=False)
        pos_kw.to_excel(xw, sheet_name="키워드", index=False)
        neg_kw.to_excel(xw, sheet_name="키워드", index=False, startcol=3)

        wb = xw.book
        # 감성요약 + 파이차트
        ws = wb["감성요약"]
        style_sheet(ws, [10, 10, 10, 12, 13])
        for r in range(2, ws.max_row + 1):
            ws.cell(r, 1).fill = PatternFill("solid", fgColor=label_fill.get(ws.cell(r, 1).value, "FFFFFF"))
        ws.cell(ws.max_row + 2, 1, f"상품번호 {product_no} · 총 {len(df)}건 · "
                                   f"{df['작성일'].min()} ~ {df['작성일'].max()}").font = Font(italic=True, color="666666")
        pie = PieChart()
        pie.title = "후기 감성 분포"
        pie.add_data(Reference(ws, min_col=2, min_row=1, max_row=4), titles_from_data=True)
        pie.set_categories(Reference(ws, min_col=1, min_row=2, max_row=4))
        pie.dataLabels = DataLabelList()
        pie.dataLabels.showPercent = True
        for idx, color in enumerate(["2E86DE", "EE5253", "A5B1C2"]):
            pt = DataPoint(idx=idx)
            pt.graphicalProperties.solidFill = color
            pie.series[0].dPt.append(pt)
        pie.height, pie.width = 9, 12
        ws.add_chart(pie, "G2")

        # 후기목록
        ws = wb["후기목록"]
        style_sheet(ws, [8, 8, 12, 10, 8, 9, 8, 28, 90, 12])
        for r in range(2, ws.max_row + 1):
            lab = ws.cell(r, 1).value
            ws.cell(r, 1).fill = PatternFill("solid", fgColor=label_fill.get(lab, "FFFFFF"))
            ws.cell(r, 1).alignment = Alignment(horizontal="center", vertical="top")
            ws.cell(r, 9).alignment = Alignment(wrap_text=True, vertical="top")
        ws.auto_filter.ref = ws.dimensions

        # 일자별추이 + 누적 막대
        ws = wb["일자별추이"]
        style_sheet(ws, [12, 8, 8, 8])
        if ws.max_row > 1:
            bar = BarChart()
            bar.type, bar.grouping, bar.overlap = "col", "stacked", 100
            bar.title = "일자별 후기 감성"
            bar.add_data(Reference(ws, min_col=2, max_col=4, min_row=1, max_row=ws.max_row), titles_from_data=True)
            bar.set_categories(Reference(ws, min_col=1, min_row=2, max_row=ws.max_row))
            for s, color in zip(bar.series, ["2E86DE", "EE5253", "A5B1C2"]):
                s.graphicalProperties.solidFill = color
            bar.height, bar.width = 9, 22
            ws.add_chart(bar, "F2")

        ws = wb["키워드"]
        style_sheet(ws, [14, 9, 3, 14, 9])
        ws.cell(1, 3).fill = PatternFill(fill_type=None)


# ---------------------------------------------------------------------------
# GUI
# ---------------------------------------------------------------------------
COLORS = {"긍정": "#4F9DFF", "부정": "#FF6B81", "중립": "#9AA5B8"}
BG, PANEL, PANEL2, TEXT, MUTED, ACCENT = "#0F1020", "#1A1B33", "#23244A", "#ECEBFF", "#8E8CB8", "#A64DFF"

STYLE = f"""
* {{ font-family: 'Malgun Gothic'; color: {TEXT}; }}
QMainWindow, QWidget#root {{ background: {BG}; }}
QLabel {{ background: transparent; }}
QFrame#header {{
    border-radius: 16px;
    background: qlineargradient(x1:0, y1:0, x2:1, y2:1, stop:0 #5F0080, stop:0.55 #8A2BE2, stop:1 #FF4FA3);
}}
QLabel#title {{ font-size: 22px; font-weight: 800; color: white; }}
QLabel#subtitle {{ font-size: 12px; color: rgba(255,255,255,0.8); }}
QFrame#panel {{ background: {PANEL}; border-radius: 14px; }}
QLineEdit, QSpinBox, QComboBox {{
    background: {PANEL2}; border: 1px solid #34356A; border-radius: 8px;
    padding: 7px 10px; selection-background-color: {ACCENT};
}}
QLineEdit:focus, QSpinBox:focus, QComboBox:focus {{ border: 1px solid {ACCENT}; }}
QComboBox::drop-down {{ border: none; width: 22px; }}
QComboBox QAbstractItemView {{ background: {PANEL2}; selection-background-color: {ACCENT}; border: none; }}
QSpinBox::up-button, QSpinBox::down-button {{ width: 16px; border: none; }}
QPushButton {{
    border: none; border-radius: 9px; padding: 9px 16px; font-weight: 700; background: {PANEL2};
}}
QPushButton:hover {{ background: #2F3066; }}
QPushButton:disabled {{ color: #5A5A80; background: #1C1D38; }}
QPushButton#primary {{
    background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 #8A2BE2, stop:1 #FF4FA3); color: white;
}}
QPushButton#primary:hover {{
    background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 #9B45F0, stop:1 #FF6BB5);
}}
QPushButton#excel {{ background: #1D6F42; color: white; }}
QPushButton#excel:hover {{ background: #23864F; }}
QPushButton#excel:disabled, QPushButton#primary:disabled {{ background: #1C1D38; color: #5A5A80; }}
QProgressBar {{
    background: {PANEL2}; border: none; border-radius: 5px; height: 10px; max-height: 10px;
    text-align: center; color: transparent;
}}
QProgressBar::chunk {{
    border-radius: 5px;
    background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 #8A2BE2, stop:1 #FF4FA3);
}}
QTabWidget::pane {{ border: none; background: {PANEL}; border-radius: 14px; }}
QTabBar::tab {{
    background: transparent; color: {MUTED}; padding: 8px 16px; margin-right: 4px;
    border-bottom: 2px solid transparent; font-weight: 700;
}}
QTabBar::tab:selected {{ color: white; border-bottom: 2px solid {ACCENT}; }}
QTableWidget {{
    background: {PANEL}; alternate-background-color: #1F2040; border: none;
    gridline-color: transparent; selection-background-color: #3B2A66;
}}
QHeaderView::section {{
    background: {PANEL2}; color: {MUTED}; border: none; padding: 8px; font-weight: 700;
}}
QScrollBar:vertical {{ background: transparent; width: 10px; }}
QScrollBar::handle:vertical {{ background: #3A3B70; border-radius: 5px; min-height: 30px; }}
QScrollBar::add-line, QScrollBar::sub-line {{ height: 0; }}
QSplitter::handle {{ background: transparent; }}
"""


class StatCard(QFrame):
    """색 띠가 있는 KPI 카드."""

    def __init__(self, title: str, color: str, icon: str):
        super().__init__()
        self.setObjectName("panel")
        self.setStyleSheet(
            f"QFrame#panel {{ background: qlineargradient(x1:0,y1:0,x2:1,y2:1, stop:0 {PANEL}, stop:1 {PANEL2});"
            f" border-left: 4px solid {color}; border-radius: 14px; }}")
        lay = QVBoxLayout(self)
        lay.setContentsMargins(16, 12, 16, 12)
        top = QLabel(f"{icon}  {title}")
        top.setStyleSheet(f"color: {MUTED}; font-size: 12px; font-weight: 700;")
        self.value = QLabel("—")
        self.value.setStyleSheet(f"color: {color}; font-size: 26px; font-weight: 800;")
        self.sub = QLabel(" ")
        self.sub.setStyleSheet(f"color: {MUTED}; font-size: 11px;")
        lay.addWidget(top)
        lay.addWidget(self.value)
        lay.addWidget(self.sub)
        shadow = QGraphicsDropShadowEffect(blurRadius=24, xOffset=0, yOffset=6)
        shadow.setColor(QColor(0, 0, 0, 120))
        self.setGraphicsEffect(shadow)

    def set(self, value: str, sub: str = " "):
        self.value.setText(value)
        self.sub.setText(sub)


class ChartCanvas(FigureCanvas):
    def __init__(self):
        self.fig = Figure(figsize=(5, 4), facecolor=PANEL, tight_layout=True)
        super().__init__(self.fig)
        self.setStyleSheet(f"background: {PANEL};")

    def new_ax(self):
        self.fig.clear()
        ax = self.fig.add_subplot(111, facecolor=PANEL)
        for sp in ax.spines.values():
            sp.set_visible(False)
        ax.tick_params(colors=MUTED, labelsize=9)
        return ax

    def placeholder(self, msg="분석 결과가 여기에 표시됩니다"):
        ax = self.new_ax()
        ax.text(0.5, 0.5, msg, ha="center", va="center", color=MUTED, fontsize=12)
        ax.axis("off")
        self.draw()


class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("컬리 후기 감성 분석기")
        self.resize(1320, 860)
        self.df: pd.DataFrame | None = None
        self.product_no = ""
        self.worker: CrawlWorker | None = None

        root = QWidget(objectName="root")
        main = QVBoxLayout(root)
        main.setContentsMargins(18, 18, 18, 14)
        main.setSpacing(14)

        # --- 헤더 배너
        header = QFrame(objectName="header")
        hl = QVBoxLayout(header)
        hl.setContentsMargins(22, 16, 22, 16)
        t = QLabel("🛒  컬리 후기 감성 분석기", objectName="title")
        st = QLabel("상품 후기를 수집해 긍정 · 부정 · 중립 의견을 한눈에 보여드려요", objectName="subtitle")
        hl.addWidget(t)
        hl.addWidget(st)

        form = QHBoxLayout()
        form.setSpacing(8)
        self.url_edit = QLineEdit(DEFAULT_URL)
        self.url_edit.setPlaceholderText("컬리 상품 URL 또는 상품번호")
        self.url_edit.setStyleSheet("background: rgba(255,255,255,0.16); border: 1px solid rgba(255,255,255,0.3); color: white;")
        self.count_spin = QSpinBox()
        self.count_spin.setRange(10, 2000)
        self.count_spin.setSingleStep(50)
        self.count_spin.setValue(300)
        self.count_spin.setSuffix(" 건")
        self.sort_combo = QComboBox()
        self.sort_combo.addItem("최근 등록순", "RECENTLY")
        self.sort_combo.addItem("추천순", "RECOMMEND")
        for w in (self.count_spin, self.sort_combo):
            w.setStyleSheet("background: rgba(255,255,255,0.16); border: 1px solid rgba(255,255,255,0.3); color: white;")
        self.run_btn = QPushButton("🚀  수집 + 분석")
        self.run_btn.setStyleSheet("QPushButton { background: white; color: #5F0080; }"
                                   "QPushButton:hover { background: #F3E8FF; }"
                                   "QPushButton:disabled { background: rgba(255,255,255,0.35); color: #5F0080; }")
        self.run_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.run_btn.clicked.connect(self.start_crawl)
        self.url_edit.returnPressed.connect(self.start_crawl)
        form.addWidget(self.url_edit, 1)
        form.addWidget(self.count_spin)
        form.addWidget(self.sort_combo)
        form.addWidget(self.run_btn)
        hl.addSpacing(6)
        hl.addLayout(form)
        main.addWidget(header)

        # --- 진행 상태
        prow = QHBoxLayout()
        self.status = QLabel("URL을 확인하고 [수집 + 분석]을 누르세요.")
        self.status.setStyleSheet(f"color: {MUTED};")
        self.progress = QProgressBar()
        self.progress.setValue(0)
        prow.addWidget(self.status)
        prow.addWidget(self.progress, 1)
        main.addLayout(prow)

        # --- KPI 카드
        cards = QHBoxLayout()
        cards.setSpacing(12)
        self.card_total = StatCard("전체 후기", ACCENT, "📝")
        self.card_pos = StatCard("긍정", COLORS["긍정"], "😊")
        self.card_neg = StatCard("부정", COLORS["부정"], "😞")
        self.card_neu = StatCard("중립", COLORS["중립"], "😐")
        for c in (self.card_total, self.card_pos, self.card_neg, self.card_neu):
            cards.addWidget(c)
        main.addLayout(cards)

        # --- 차트 탭
        self.tabs = QTabWidget()
        self.donut = ChartCanvas()
        self.trend = ChartCanvas()
        self.kw = ChartCanvas()
        self.tabs.addTab(self.donut, "🍩 감성 분포")
        self.tabs.addTab(self.trend, "📈 일자별 추이")
        self.tabs.addTab(self.kw, "🔑 키워드 TOP")
        for c in (self.donut, self.trend, self.kw):
            c.placeholder()

        # --- 후기 표
        right = QFrame(objectName="panel")
        rv = QVBoxLayout(right)
        rv.setContentsMargins(14, 12, 14, 12)
        bar = QHBoxLayout()
        head = QLabel("💬 후기 목록")
        head.setStyleSheet("font-size: 15px; font-weight: 800;")
        self.search_edit = QLineEdit()
        self.search_edit.setPlaceholderText("🔍 내용 검색")
        self.search_edit.textChanged.connect(self.fill_table)
        self.filter_combo = QComboBox()
        self.filter_combo.addItems(["전체", "긍정", "부정", "중립"])
        self.filter_combo.currentTextChanged.connect(self.fill_table)
        bar.addWidget(head)
        bar.addStretch()
        bar.addWidget(self.search_edit)
        bar.addWidget(self.filter_combo)
        rv.addLayout(bar)

        self.table = QTableWidget(0, 4)
        self.table.setHorizontalHeaderLabels(["감성", "점수", "작성일", "내용"])
        hh = self.table.horizontalHeader()
        for i in range(3):
            hh.setSectionResizeMode(i, QHeaderView.ResizeMode.ResizeToContents)
        hh.setSectionResizeMode(3, QHeaderView.ResizeMode.Stretch)
        self.table.setWordWrap(True)
        self.table.setAlternatingRowColors(True)
        self.table.setShowGrid(False)
        self.table.setSelectionBehavior(QTableWidget.SelectionBehavior.SelectRows)
        self.table.setEditTriggers(QTableWidget.EditTrigger.NoEditTriggers)
        self.table.verticalHeader().setVisible(False)
        rv.addWidget(self.table, 1)

        btns = QHBoxLayout()
        self.count_lbl = QLabel("")
        self.count_lbl.setStyleSheet(f"color: {MUTED};")
        self.excel_btn = QPushButton("📊  엑셀 저장", objectName="excel")
        self.csv_btn = QPushButton("📄  CSV 저장")
        for b in (self.excel_btn, self.csv_btn):
            b.setEnabled(False)
            b.setCursor(Qt.CursorShape.PointingHandCursor)
        self.excel_btn.clicked.connect(self.save_excel)
        self.csv_btn.clicked.connect(self.save_csv)
        btns.addWidget(self.count_lbl)
        btns.addStretch()
        btns.addWidget(self.csv_btn)
        btns.addWidget(self.excel_btn)
        rv.addLayout(btns)

        splitter = QSplitter(Qt.Orientation.Horizontal)
        splitter.addWidget(self.tabs)
        splitter.addWidget(right)
        splitter.setSizes([560, 760])
        splitter.setHandleWidth(12)
        main.addWidget(splitter, 1)
        self.setCentralWidget(root)

    # ----- 수집
    def start_crawl(self):
        no = parse_product_no(self.url_edit.text())
        if not no:
            QMessageBox.warning(self, "입력 오류", "컬리 상품 URL(…/goods/번호) 또는 상품번호를 입력하세요.")
            return
        if self.worker and self.worker.isRunning():
            return
        self.product_no = no
        self.run_btn.setEnabled(False)
        self.excel_btn.setEnabled(False)
        self.csv_btn.setEnabled(False)
        self.progress.setValue(0)
        self.status.setText(f"⏳ 상품 {no} 후기 수집 중…")
        self.worker = CrawlWorker(no, self.count_spin.value(), self.sort_combo.currentData())
        self.worker.progress.connect(self.on_progress)
        self.worker.finished_ok.connect(self.on_done)
        self.worker.failed.connect(self.on_fail)
        self.worker.start()

    def on_progress(self, n, total):
        self.progress.setMaximum(total)
        self.progress.setValue(n)
        self.status.setText(f"⏳ 후기 {n} / {total}개 수집 중…")

    def on_fail(self, msg):
        self.run_btn.setEnabled(True)
        self.status.setText(f"⚠️ {msg}")
        QMessageBox.critical(self, "오류", msg)

    def on_done(self, df: pd.DataFrame):
        self.run_btn.setEnabled(True)
        if df.empty:
            self.status.setText("수집된 후기가 없습니다.")
            return
        df["점수"] = df["내용"].apply(sentiment_score)
        df["감성"] = df["점수"].apply(label_of)
        df["글자수"] = df["내용"].str.len()
        self.df = df
        self.progress.setValue(self.progress.maximum())
        self.status.setText(f"✅ 후기 {len(df)}개 수집·분석 완료  ({df['작성일'].min()} ~ {df['작성일'].max()})")
        self.excel_btn.setEnabled(True)
        self.csv_btn.setEnabled(True)
        self.update_cards()
        self.draw_donut()
        self.draw_trend()
        self.draw_keywords()
        self.fill_table()

    # ----- KPI
    def update_cards(self):
        df = self.df
        n = len(df)
        cnt = df["감성"].value_counts()
        self.card_total.set(f"{n:,}", f"평균 {df['글자수'].mean():.0f}자 · 평균 점수 {df['점수'].mean():+.2f}")
        for card, lab in ((self.card_pos, "긍정"), (self.card_neg, "부정"), (self.card_neu, "중립")):
            c = int(cnt.get(lab, 0))
            card.set(f"{c / n * 100:.1f}%", f"{c:,}건")

    # ----- 차트
    def draw_donut(self):
        df = self.df
        counts = df["감성"].value_counts().reindex(["긍정", "부정", "중립"], fill_value=0)
        counts = counts[counts > 0]
        ax = self.donut.new_ax()
        wedges, texts, autos = ax.pie(
            counts.values, labels=[f"{k}  {v}건" for k, v in counts.items()],
            colors=[COLORS[k] for k in counts.index], autopct="%1.1f%%", pctdistance=0.79,
            startangle=90, counterclock=False,
            explode=[0.04 if k == "부정" else 0 for k in counts.index],
            wedgeprops={"width": 0.42, "edgecolor": PANEL, "linewidth": 3},
            textprops={"color": TEXT, "fontsize": 11, "fontweight": "bold"},
        )
        for a in autos:
            a.set_color("white")
            a.set_fontsize(10)
        pos_rate = counts.get("긍정", 0) / len(df) * 100
        ax.text(0, 0.08, f"{pos_rate:.0f}%", ha="center", va="center", fontsize=30,
                fontweight="bold", color=COLORS["긍정"])
        ax.text(0, -0.2, "긍정 비율", ha="center", va="center", fontsize=11, color=MUTED)
        ax.set_title(f"후기 감성 분포 · 총 {len(df)}건", color=TEXT, fontsize=14, fontweight="bold", pad=14)
        ax.axis("equal")
        self.donut.draw()

    def draw_trend(self):
        df = self.df
        daily = (pd.crosstab(pd.to_datetime(df["작성일"]), df["감성"])
                 .reindex(columns=["긍정", "부정", "중립"], fill_value=0).sort_index())
        ax = self.trend.new_ax()
        x = range(len(daily))
        bottom = pd.Series(0, index=daily.index)
        for lab in ["긍정", "중립", "부정"]:
            ax.bar(x, daily[lab], bottom=bottom, color=COLORS[lab], label=lab, width=0.8)
            bottom += daily[lab]
        step = max(1, len(daily) // 8)
        ax.set_xticks(list(x)[::step])
        ax.set_xticklabels([d.strftime("%m-%d") for d in daily.index[::step]], rotation=0)
        ax.grid(axis="y", color="#2C2D55", linewidth=0.8)
        ax.set_axisbelow(True)
        ax.yaxis.set_major_locator(MaxNLocator(integer=True))
        ax.set_ylabel("후기 수", color=MUTED)
        leg = ax.legend(frameon=False, loc="upper left", ncol=3)
        for t in leg.get_texts():
            t.set_color(TEXT)
        ax.set_title("일자별 감성 추이", color=TEXT, fontsize=14, fontweight="bold", pad=12)
        self.trend.draw()

    def draw_keywords(self):
        df = self.df
        pos = keyword_hits(df["내용"], POSITIVE_WORDS, 8)
        neg = keyword_hits(df["내용"], NEGATIVE_WORDS, 8)
        self.kw.fig.clear()
        for i, (s, lab) in enumerate(((pos, "긍정"), (neg, "부정"))):
            ax = self.kw.fig.add_subplot(1, 2, i + 1, facecolor=PANEL)
            for sp in ax.spines.values():
                sp.set_visible(False)
            ax.tick_params(colors=TEXT, labelsize=10, length=0)
            ax.set_xticks([])
            if s.empty:
                ax.text(0.5, 0.5, "없음", ha="center", color=MUTED, transform=ax.transAxes)
                ax.set_yticks([])
            else:
                s = s[::-1]
                bars = ax.barh(s.index, s.values, color=COLORS[lab], height=0.6)
                for b, v in zip(bars, s.values):
                    ax.text(b.get_width(), b.get_y() + b.get_height() / 2, f" {v}",
                            va="center", color=MUTED, fontsize=9)
            ax.set_title(f"{lab} 키워드 TOP", color=COLORS[lab], fontsize=13, fontweight="bold")
        self.kw.draw()

    # ----- 표
    def fill_table(self, *_):
        if self.df is None:
            return
        view = self.df
        sel = self.filter_combo.currentText()
        if sel != "전체":
            view = view[view["감성"] == sel]
        q = self.search_edit.text().strip()
        if q:
            view = view[view["내용"].str.contains(q, case=False, regex=False)]
        self.table.setUpdatesEnabled(False)
        self.table.setRowCount(len(view))
        for i, (_, r) in enumerate(view.iterrows()):
            label = QTableWidgetItem(f"● {r['감성']}")
            label.setForeground(QColor(COLORS[r["감성"]]))
            f = label.font()
            f.setBold(True)
            label.setFont(f)
            score = QTableWidgetItem(f"{r['점수']:+.1f}")
            score.setTextAlignment(Qt.AlignmentFlag.AlignCenter)
            score.setForeground(QColor(COLORS[r["감성"]]))
            self.table.setItem(i, 0, label)
            self.table.setItem(i, 1, score)
            self.table.setItem(i, 2, QTableWidgetItem(r["작성일"]))
            self.table.setItem(i, 3, QTableWidgetItem(r["내용"].replace("\n", " ")))
        self.table.resizeRowsToContents()
        self.table.setUpdatesEnabled(True)
        self.count_lbl.setText(f"{len(view):,}건 표시 중")

    # ----- 저장
    def save_excel(self):
        if self.df is None:
            return
        path, _ = QFileDialog.getSaveFileName(
            self, "엑셀 저장", f"kurly_reviews_{self.product_no}.xlsx", "Excel (*.xlsx)")
        if not path:
            return
        try:
            export_excel(self.df, path, self.product_no)
        except PermissionError:
            QMessageBox.warning(self, "저장 실패", "파일이 다른 프로그램(엑셀 등)에서 열려 있습니다. 닫고 다시 시도하세요.")
            return
        self.status.setText(f"📊 엑셀 저장 완료: {path}")

    def save_csv(self):
        if self.df is None:
            return
        path, _ = QFileDialog.getSaveFileName(
            self, "CSV 저장", f"kurly_reviews_{self.product_no}.csv", "CSV (*.csv)")
        if path:
            self.df.to_csv(path, index=False, encoding="utf-8-sig")
            self.status.setText(f"📄 CSV 저장 완료: {path}")


def main():
    app = QApplication(sys.argv)
    app.setStyle("Fusion")
    app.setFont(QFont("Malgun Gothic", 10))
    app.setStyleSheet(STYLE)
    w = MainWindow()
    w.show()
    sys.exit(app.exec())


if __name__ == "__main__":
    main()
