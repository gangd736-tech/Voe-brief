import json
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import yfinance as yf


KST = ZoneInfo("Asia/Seoul")
ET = ZoneInfo("America/New_York")
ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "data.json"


def fetch_quote(symbol: str, period: str = "5d") -> dict:
    ticker = yf.Ticker(symbol)
    hist = ticker.history(period=period, interval="1d", auto_adjust=False)
    if hist.empty or len(hist) < 1:
        raise RuntimeError(f"Failed to fetch history for {symbol}")

    last_row = hist.iloc[-1]
    prev_row = hist.iloc[-2] if len(hist) >= 2 else last_row

    price = float(last_row["Close"])
    prev_close = float(prev_row["Close"])
    day_low = float(last_row["Low"])
    day_high = float(last_row["High"])
    trade_date = hist.index[-1].to_pydatetime()

    change = price - prev_close
    change_pct = (change / prev_close) * 100 if prev_close else 0.0

    return {
        "ticker": ticker,
        "hist": hist,
        "price": price,
        "prev_close": prev_close,
        "change": change,
        "change_pct": change_pct,
        "day_low": day_low,
        "day_high": day_high,
        "trade_date": trade_date,
    }


def clamp_pct(value: float, low: float, high: float) -> int:
    if high <= low:
        return 50
    ratio = ((value - low) / (high - low)) * 100
    return max(0, min(100, round(ratio)))


def format_signed_pct(pct: float) -> str:
    sign = "+" if pct >= 0 else ""
    return f"{sign}{pct:.2f}%"


def describe_index(name: str, pct: float) -> str:
    if abs(pct) < 0.15:
        return f"{name}는 보합권"
    if pct >= 1.0:
        return f"{name}는 강세"
    if pct > 0:
        return f"{name}는 소폭 상승"
    if pct <= -1.0:
        return f"{name}는 약세"
    return f"{name}는 소폭 하락"


def main() -> None:
    now_kst = datetime.now(KST)
    now_et = now_kst.astimezone(ET)

    sp500 = fetch_quote("^GSPC")
    nasdaq = fetch_quote("^IXIC")
    dow = fetch_quote("^DJI")
    tnx = fetch_quote("^TNX")
    voe_1y = fetch_quote("VOE", period="1y")

    voe_hist = voe_1y["hist"]
    voe_price = voe_1y["price"]
    voe_prev = voe_1y["prev_close"]
    voe_pct = voe_1y["change_pct"]
    voe_day_low = voe_1y["day_low"]
    voe_day_high = voe_1y["day_high"]

    year_low = float(voe_hist["Low"].min())
    year_high = float(voe_hist["High"].max())
    ma200_series = voe_hist["Close"].tail(200)
    ma200 = float(ma200_series.mean())
    ma200_diff_pct = ((voe_price - ma200) / ma200) * 100 if ma200 else 0.0
    ma200_dir_label = "위" if ma200_diff_pct >= 0 else "아래"
    ma200_diff_text = f"{ma200_diff_pct:+.1f}% {ma200_dir_label}"

    chart_hist = voe_hist.tail(65)
    closes = [round(float(val), 2) for val in chart_hist["Close"].tolist()]
    start_date = chart_hist.index[0].strftime("%Y-%m-%d")
    end_date = chart_hist.index[-1].strftime("%Y-%m-%d")
    start_ym = chart_hist.index[0].strftime("%Y.%m")
    end_m = chart_hist.index[-1].strftime("%m")

    month_indices = [0, len(chart_hist) // 3, (len(chart_hist) * 2) // 3, len(chart_hist) - 1]
    chart_months = [f"{chart_hist.index[i].month}월" for i in month_indices]

    us_date_short = voe_1y["trade_date"].strftime("%m.%d")
    us_date_full = voe_1y["trade_date"].strftime("%Y.%m.%d")
    us_date_kor = voe_1y["trade_date"].strftime("%Y년 %m월 %d일")
    kst_date_full = now_kst.strftime("%Y.%m.%d")
    time_label = f"{us_date_short} 종가"

    sp_str = f"{sp500['price']:,.2f}"
    nq_str = f"{nasdaq['price']:,.2f}"
    dj_str = f"{dow['price']:,.2f}"
    tnx_str = f"{tnx['price']:.2f}%"
    tnx_delta_str = f"{tnx['change']:+.2f}p"

    alert_status = "2% 기준 충족 (알림)" if abs(voe_pct) >= 2.0 else "2% 기준 미달"
    ma_sentence = (
        f"200일선 {ma200:.2f}달러를 약 {abs(ma200_diff_pct):.1f}% 웃돕니다."
        if ma200_diff_pct >= 0
        else f"200일선 {ma200:.2f}달러를 약 {abs(ma200_diff_pct):.1f}% 밑돕니다."
    )

    market_headline = (
        "미 증시 동반 상승"
        if sp500["change_pct"] > 0.2 and nasdaq["change_pct"] > 0.2 and dow["change_pct"] > 0.2
        else "미 증시 동반 약세"
        if sp500["change_pct"] < -0.2 and nasdaq["change_pct"] < -0.2 and dow["change_pct"] < -0.2
        else "지수별 온도차, 혼조 마감"
    )

    voe_headline = (
        f"VOE, 200일선 위에서 {voe_pct:+.2f}% 마감"
        if ma200_diff_pct >= 0
        else f"VOE, 200일선 아래에서 {voe_pct:+.2f}% 마감"
    )

    tnx_dir = "상승" if tnx["change"] > 0.005 else "하락" if tnx["change"] < -0.005 else "보합"
    tnx_headline = f"10년물 {tnx['price']:.2f}%, 전일 대비 {tnx_dir}"

    deck = (
        f"{describe_index('다우', dow['change_pct'])}, "
        f"{describe_index('S&P 500', sp500['change_pct'])}, "
        f"{describe_index('나스닥', nasdaq['change_pct'])}으로 마감했습니다. "
        f"VOE는 ${voe_price:.2f}({format_signed_pct(voe_pct)}), 10년물 국채금리는 {tnx_str}입니다."
    )

    market_summary = (
        f"다우 {dj_str} ({format_signed_pct(dow['change_pct'])}), "
        f"S&P 500 {sp_str} ({format_signed_pct(sp500['change_pct'])}), "
        f"나스닥 {nq_str} ({format_signed_pct(nasdaq['change_pct'])})로 거래를 마쳤습니다."
    )

    voe_summary = (
        f"VOE는 {voe_price:.2f}달러로 전일 종가 대비 {format_signed_pct(voe_pct)} 움직였습니다. "
        f"당일 범위는 {voe_day_low:.2f}~{voe_day_high:.2f}달러, {ma_sentence} "
        f"52주 범위는 {year_low:.2f}~{year_high:.2f}달러입니다."
    )

    tnx_summary = (
        f"미국 10년물 국채금리는 {tnx_str}로 전일 대비 {tnx_delta_str} 변동했습니다. "
        f"장중 {tnx['day_low']:.2f}~{tnx['day_high']:.2f}% 범위에서 움직였습니다."
    )

    brief_text = (
        f"{kst_date_full} 미국장·VOE 브리핑\n"
        f"기준: {us_date_full} 미국장 마감 (갱신: {now_kst.strftime('%Y.%m.%d %H:%M')} KST)\n\n"
        f"[시장] {market_headline}\n"
        f"- 다우 {dj_str} ({format_signed_pct(dow['change_pct'])}), "
        f"S&P 500 {sp_str} ({format_signed_pct(sp500['change_pct'])}), "
        f"나스닥 {nq_str} ({format_signed_pct(nasdaq['change_pct'])}).\n\n"
        f"[VOE] {voe_headline}\n"
        f"- VOE {voe_price:.2f}달러 ({format_signed_pct(voe_pct)}), "
        f"당일 범위 {voe_day_low:.2f}~{voe_day_high:.2f}달러.\n"
        f"- {ma_sentence} 52주 범위는 {year_low:.2f}~{year_high:.2f}달러입니다.\n\n"
        f"[금리] {tnx_headline}\n"
        f"- 미국 10년물 국채금리 {tnx_str} ({tnx_delta_str}).\n\n"
        f"[점검] VOE 가격 변동: {voe_price:.2f} · {format_signed_pct(voe_pct)} · {alert_status}\n\n"
        f"출처: Yahoo Finance, Vanguard\n"
        f"투자 조언이 아닙니다."
    )

    payload = {
        "sessionLabel": "일일 마감 스냅샷",
        "sessionTime": f"{us_date_short} 마감 · {now_kst.strftime('%H:%M')} KST",
        "kicker": f"DAILY MARKET NOTE · {kst_date_full}",
        "deck": deck,
        "meta": f"{us_date_short} 마감 기준 · 투자 조언 아님",
        "footerCopy": (
            f"{us_date_kor} 미국 정규장 마감 기준(한국시간 {now_kst.strftime('%Y.%m.%d %H:%M')} 갱신) "
            "데이터입니다. 지연 또는 수정될 수 있으며 투자 판단의 근거로 쓰지 마세요."
        ),
        "tickers": [
            {
                "name": "S&P 500",
                "value": sp_str,
                "delta": format_signed_pct(sp500["change_pct"]),
                "isUp": sp500["change_pct"] >= 0,
                "time": time_label,
                "isFocus": False,
            },
            {
                "name": "NASDAQ",
                "value": nq_str,
                "delta": format_signed_pct(nasdaq["change_pct"]),
                "isUp": nasdaq["change_pct"] >= 0,
                "time": time_label,
                "isFocus": False,
            },
            {
                "name": "DOW 30",
                "value": dj_str,
                "delta": format_signed_pct(dow["change_pct"]),
                "isUp": dow["change_pct"] >= 0,
                "time": time_label,
                "isFocus": False,
            },
            {
                "name": "US 10Y",
                "value": tnx_str,
                "delta": tnx_delta_str,
                "isUp": tnx["change"] >= 0,
                "time": time_label,
                "isFocus": False,
            },
            {
                "name": "VOE",
                "value": f"{voe_price:.2f}",
                "delta": format_signed_pct(voe_pct),
                "isUp": voe_pct >= 0,
                "time": time_label,
                "isFocus": True,
            },
        ],
        "stories": [
            {
                "category": "market",
                "tag": "시장",
                "time": time_label,
                "title": market_headline,
                "summary": market_summary,
                "sources": [
                    {"label": "Yahoo Finance · S&P 500", "url": "https://finance.yahoo.com/quote/%5EGSPC/"},
                    {"label": "Yahoo Finance · Nasdaq", "url": "https://finance.yahoo.com/quote/%5EIXIC/"},
                    {"label": "Yahoo Finance · Dow 30", "url": "https://finance.yahoo.com/quote/%5EDJI/"},
                ],
            },
            {
                "category": "voe",
                "tag": "VOE",
                "time": time_label,
                "title": voe_headline,
                "summary": voe_summary,
                "sources": [
                    {"label": "Yahoo Finance · VOE", "url": "https://finance.yahoo.com/quote/VOE/"},
                    {"label": "Vanguard", "url": "https://investor.vanguard.com/investment-products/etfs/profile/voe"},
                ],
            },
            {
                "category": "market",
                "tag": "시장",
                "time": time_label,
                "title": tnx_headline,
                "summary": tnx_summary,
                "sources": [
                    {"label": "Yahoo Finance · US 10Y", "url": "https://finance.yahoo.com/quote/%5ETNX/"},
                ],
            },
        ],
        "voe": {
            "price": round(voe_price, 2),
            "changePct": round(voe_pct, 2),
            "isUp": voe_pct >= 0,
            "asof": f"{us_date_full} 마감 · 전일 종가 ${voe_prev:.2f}",
            "chartPeriod": f"{start_ym}–{end_m}",
            "chartMonths": chart_months,
            "chartNote": f"일별 종가 · {us_date_short} 마감 기준",
            "dayRangeText": f"{voe_day_low:.2f} — {voe_day_high:.2f}",
            "dayPosPct": clamp_pct(voe_price, voe_day_low, voe_day_high),
            "yearRangeText": f"{year_low:.2f} — {year_high:.2f}",
            "yearPosPct": clamp_pct(voe_price, year_low, year_high),
            "ma200": round(ma200, 2),
            "ma200DiffPct": round(ma200_diff_pct, 1),
            "ma200DiffText": ma200_diff_text,
            "dataType": "일일 마감",
            "checkPriceDetail": f"{voe_price:.2f} · {format_signed_pct(voe_pct)} · {alert_status}",
            "chart": {
                "start": start_date,
                "end": end_date,
                "closes": closes,
            },
        },
        "briefText": brief_text,
    }

    DATA_PATH.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Updated {DATA_PATH} for {us_date_full} (VOE ${voe_price:.2f})")


if __name__ == "__main__":
    main()
