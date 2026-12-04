#!/usr/bin/env python3
"""Generate a fictional registry-style PDF; no original document is read.
Optional developer tool: Python + reportlab and an installed Unicode TTF.
"""
import argparse
import calendar
from pathlib import Path

from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('output', type=Path)
parser.add_argument('--font', default='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')
parser.add_argument('--contribution-floor', action='store_true', help='Fictional 2020 September low-wage full month')
parser.add_argument('--2020-service', dest='service_2020', action='store_true', help='Fictional 2020 January–August half-minimum-wage period')
parser.add_argument('--historical-proportional-service', action='store_true', help='Fictional 1997, 2006 and 2013 half-minimum-wage periods')
parser.add_argument('--short-amount-service', action='store_true', help='Fictional 20-year career with 11 half-minimum-wage years')
parser.add_argument('--sickness-service', action='store_true', help='Fictional 2014 low-wage year with 57 sickness days plus ordinary career')
parser.add_argument('--proportional-service', action='store_true', help='Fictional 2017 low-wage year plus ordinary career')
parser.add_argument('--mixed-benefit', action='store_true', help='Fictional 2024 sequential unemployment and employment')
parser.add_argument('--isolated-benefit', choices=['gyet', 'gyed', 'jobseeker'], help='Fictional career with one isolated modern benefit')
parser.add_argument('--gyes-career', action='store_true', help='Complete fictional career with isolated 2024 GYES')
parser.add_argument('--jenyi-career', action='store_true', help='Fictional 1995 JENYI salary and bonus plus ordinary career')
parser.add_argument('--oldest-jel', action='store_true', help='Fictional 1989–1991 primary company-member bases plus ordinary career')
parser.add_argument('--early-jel', action='store_true', help='Fictional 1992–1995 primary company-member bases plus ordinary career')
parser.add_argument('--primary-jel', action='store_true', help='Fictional 1996 primary company member plus ordinary career')
parser.add_argument('--early-sole-proprietor', action='store_true', help='Fictional 1992–1996 sole-proprietor bases plus ordinary career')
parser.add_argument('--sole-proprietor-bases', action='store_true', help='Fictional 2008 and 2012 sole-proprietor bases within historical ceilings')
parser.add_argument('--capped-bases', action='store_true', help='Fictional 2008 and 2012 reported bases within historical ceilings')
parser.add_argument('--transition-bases', action='store_true', help='Fictional 2020 split mandate bases')
parser.add_argument('--historical-bases', action='store_true', help='Fictional 2013–2019 nonemployee reported pension bases')
parser.add_argument('--reported-bases', action='store_true', help='Fictional 2021–2025 nonemployee reported pension bases')
parser.add_argument('--daily-ceilings', action='store_true', help='Fictional 1994–2013 daily ceiling transition probes')
parser.add_argument('--early-jenyi', action='store_true', help='Fictional 1992 split employee/JENYI and 1993 JENYI records')
parser.add_argument('--early-ceilings', action='store_true', help='Add fictional 1992–93 records to the ordinary career fixture')
parser.add_argument('--capped-concurrent', action='store_true', help='Complete fictional career with a concurrent 2012 mandate at the shared ceiling')
parser.add_argument('--concurrent-career', action='store_true', help='Complete fictional career with a concurrent 2019 mandate')
parser.add_argument('--concurrent', action='store_true', help='Fictional 2019 mixed insured relationships and divisor draft')
parser.add_argument('--career', action='store_true', help='Complete fictional ordinary 2006–2025 career')
parser.add_argument('--merged-insurance-dates', action='store_true', help='Merge two date cells and employer text in the PDF.js text layer')
parser.add_argument('--filled-grid', action='store_true', help='Draw table rules as thin filled black rectangles')
parser.add_argument('--split', action='store_true', help='Split the last row of each first career table page')
parser.add_argument('--headerless', action='store_true', help='Omit repeated headers on the second page of each career table')
args = parser.parse_args()
if args.merged_insurance_dates and (not args.career or any(v for k, v in vars(args).items() if k not in ('output', 'font', 'career', 'merged_insurance_dates'))):
    parser.error('--merged-insurance-dates requires the plain --career fixture')
if args.contribution_floor and any(v for k, v in vars(args).items() if k not in ('output', 'font', 'contribution_floor')):
    parser.error('--contribution-floor is a separate fixture')
if args.contribution_floor:
    args.career = True
if args.service_2020 and any(v for k, v in vars(args).items() if k not in ('output', 'font', 'service_2020')):
    parser.error('--2020-service is a separate fixture')
if args.service_2020:
    args.career = True
if args.historical_proportional_service and any(v for k, v in vars(args).items() if k not in ('output', 'font', 'historical_proportional_service')):
    parser.error('--historical-proportional-service is a separate fixture')
if args.short_amount_service and any(v for k, v in vars(args).items() if k not in ('output', 'font', 'short_amount_service')):
    parser.error('--short-amount-service is a separate fixture')
if args.short_amount_service:
    args.career = True
# Half the annual minimum wage, including the 2021 and 2023 changes.
short_amount_wages = {2014: 609000, 2015: 630000, 2016: 666000, 2017: 765000, 2018: 828000, 2019: 894000, 2021: 1001200, 2022: 1200000, 2023: 1409400, 2024: 1600800, 2025: 1744800}
if args.sickness_service and any(v for k, v in vars(args).items() if k not in ('output', 'font', 'sickness_service')):
    parser.error('--sickness-service is a separate fixture')
if args.sickness_service:
    args.career = True
if args.proportional_service and any(v for k, v in vars(args).items() if k not in ('output', 'font', 'proportional_service')):
    parser.error('--proportional-service is a separate fixture')
if args.proportional_service:
    args.career = True
if args.early_sole_proprietor and any(v for k, v in vars(args).items() if k not in ('output', 'font', 'early_sole_proprietor')):
    parser.error('--early-sole-proprietor is a separate fixture')
if args.sole_proprietor_bases and any(v for k, v in vars(args).items() if k not in ('output', 'font', 'sole_proprietor_bases')):
    parser.error('--sole-proprietor-bases is a separate fixture')
if (args.early_jel or args.oldest_jel) and any((args.early_jenyi, args.jenyi_career, args.primary_jel, args.capped_bases, args.capped_concurrent, args.transition_bases, args.gyes_career, args.isolated_benefit, args.mixed_benefit, args.concurrent_career, args.historical_bases, args.reported_bases, args.daily_ceilings, args.early_ceilings, args.career, args.concurrent, args.split, args.headerless)):
    parser.error('--early-jel and --oldest-jel are separate fixtures')
if args.early_jel and args.oldest_jel:
    parser.error('Choose one JEL fixture')
if args.early_jenyi and any((args.jenyi_career, args.primary_jel, args.capped_bases, args.capped_concurrent, args.transition_bases, args.gyes_career, args.isolated_benefit, args.mixed_benefit, args.concurrent_career, args.historical_bases, args.reported_bases, args.daily_ceilings, args.early_ceilings, args.career, args.concurrent, args.split, args.headerless)):
    parser.error('--early-jenyi is a separate fixture')
if args.jenyi_career and (args.primary_jel or args.capped_bases or args.capped_concurrent or args.transition_bases or args.gyes_career or args.isolated_benefit or args.mixed_benefit or args.concurrent_career or args.historical_bases or args.reported_bases or args.daily_ceilings or args.early_ceilings or args.career or args.concurrent or args.split or args.headerless):
    parser.error('--jenyi-career is a separate fixture')
if args.primary_jel and (args.capped_bases or args.capped_concurrent or args.transition_bases or args.gyes_career or args.isolated_benefit or args.mixed_benefit or args.concurrent_career or args.historical_bases or args.reported_bases or args.daily_ceilings or args.early_ceilings or args.career or args.concurrent or args.split or args.headerless):
    parser.error('--primary-jel is a separate fixture')
if args.capped_concurrent and (args.capped_bases or args.transition_bases or args.gyes_career or args.isolated_benefit or args.mixed_benefit or args.concurrent_career or args.historical_bases or args.reported_bases or args.daily_ceilings or args.early_ceilings or args.career or args.concurrent or args.split or args.headerless):
    parser.error('--capped-concurrent is a separate fixture')
if args.capped_bases and (args.transition_bases or args.gyes_career or args.isolated_benefit or args.mixed_benefit or args.concurrent_career or args.historical_bases or args.reported_bases or args.daily_ceilings or args.early_ceilings or args.career or args.concurrent or args.split or args.headerless):
    parser.error('--capped-bases is a separate fixture')
if args.transition_bases and (args.gyes_career or args.isolated_benefit or args.mixed_benefit or args.concurrent_career or args.historical_bases or args.reported_bases or args.daily_ceilings or args.early_ceilings or args.career or args.concurrent or args.split or args.headerless):
    parser.error('--transition-bases is a separate fixture')
if (args.gyes_career or args.isolated_benefit or args.mixed_benefit) and (args.concurrent_career or args.historical_bases or args.reported_bases or args.daily_ceilings or args.early_ceilings or args.career or args.concurrent or args.split or args.headerless):
    parser.error('Isolated-benefit careers are separate fixtures')
if sum(bool(x) for x in (args.gyes_career, args.isolated_benefit, args.mixed_benefit)) > 1:
    parser.error('Choose only one isolated benefit fixture')
if args.concurrent_career and (args.historical_bases or args.reported_bases or args.daily_ceilings or args.early_ceilings or args.career or args.concurrent or args.split or args.headerless):
    parser.error('--concurrent-career is a separate fixture')
if args.historical_bases and (args.reported_bases or args.daily_ceilings or args.early_ceilings or args.career or args.concurrent or args.split or args.headerless):
    parser.error('--historical-bases is a separate fixture')
if args.reported_bases and (args.daily_ceilings or args.early_ceilings or args.career or args.concurrent or args.split or args.headerless):
    parser.error('--reported-bases is a separate fixture')
if args.daily_ceilings and (args.early_ceilings or args.career or args.concurrent or args.split or args.headerless):
    parser.error('--daily-ceilings is a separate fixture')
if args.early_ceilings and (args.career or args.concurrent or args.split or args.headerless):
    parser.error('--early-ceilings is a separate fixture')
if (args.split or args.headerless) and not args.career:
    parser.error('--split and --headerless require --career')
if args.concurrent and args.career:
    parser.error('--concurrent and --career are mutually exclusive')
pdfmetrics.registerFont(TTFont('Fixture', args.font))
c = canvas.Canvas(str(args.output), pagesize=(842, 595), invariant=1)
c.setTitle('Fictional pension registry parser fixture')
c.setAuthor('nyugdijkalkulator synthetic fixture')


def write(text, x, y, size=9):
    c.setFont('Fixture', size)
    c.drawCentredString(x, 595-y, str(text))


def title(page):
    write('KITALÁLT TESZTDOKUMENTUM – NEM HATÓSÁGI IRAT', 421, 35, 14)
    # Open split rows have no closing horizontal boundary: keep their page
    # number outside the financial columns. Ordinary fixtures intentionally
    # retain a centered footer to exercise the closed-grid ownership guard.
    write(f'Minta / {page}', 810 if args.split else 421, 560)


def table(kind, top, rows, variant=False, open_last=False, headerless=False):
    if kind == 'insurance':
        centers = [65,115,175,245,345,415,485,585,665,725,785]
        headers = ['Sorszám','kezdete','vége','Foglalkoztató','Jogviszony','Figyelembe','Jogosító idő','Munkakör','Keszonos','Bányászidő','Napok']
    else:
        centers = [65,120,180,225,295,390,455,495,535,585,630,685,745]
        headers = ['Sorszám','kezdete','vége','Napok','Foglalkoztató','Jogviszony','jövedelem','jutalom','részesedés','jövedelem','jutalom','Járulékalapot','Befizetett']
    if variant:
        centers = [x + (i % 3 - 1) * 3 for i, x in enumerate(centers)]
        headers = ['SORSZ.' if i == 0 else h.upper() for i, h in enumerate(headers)]
    edges = [centers[0]-25]+[(a+b)/2 for a,b in zip(centers,centers[1:])]+[centers[-1]+30]
    merged = args.merged_insurance_dates and kind == 'insurance' and c.getPageNumber() == 2
    if merged:
        edges[3] = 200
    header_h, row_h = (0 if headerless else 46), 28
    bottom = top+header_h+len(rows)*row_h
    for i, x in enumerate(edges):
        # Internal group boundaries start below the shared heading.
        upper = top + 24 if not headerless and kind == 'earnings' and i in (7, 8, 10) else top
        if args.filled_grid:
            c.rect(x-.3, 595-bottom, .6, bottom-upper, stroke=0, fill=1)
        else:
            c.line(x,595-upper,x,595-bottom)
    for y in [top,*([top+header_h] if header_h else []),*[top+header_h+i*row_h for i in range(1,len(rows)+(0 if open_last else 1))]]:
        if args.filled_grid:
            c.rect(edges[0], 595-y-.3, edges[-1]-edges[0], .6, stroke=0, fill=1)
        else:
            c.line(edges[0],595-y,edges[-1],595-y)
    if not headerless:
        for i,(x,heading) in enumerate(zip(centers,headers)):
            lower = i in (1,2) or (kind=='earnings' and 6<=i<=10)
            write(heading,x,top+(35 if lower else 20),6 if variant else 7)
        if kind=='insurance':
            write('napok száma',centers[5],top+32,7)
        else:
            write('Járulékköteles',495,top+14,7)
            write('adómentes',608,top+14,7)
    for n,row in enumerate(rows):
        for x,value in zip(centers,row):
            if merged and n == 0 and x in (115, 175, 245):
                # Tight spacing produces a single PDF.js text item. Wide
                # employer letters distort proportional date-token widths.
                c.setFont('Helvetica', 10)
                c.drawString({115: 91.5, 175: 145.5, 245: 200.5}[x],
                             595-(top+header_h+n*row_h+18), str(value) if x != 245 else 'WWWWWW WWW')
                continue
            if value is not None:
                if isinstance(value, tuple):
                    for i, line in enumerate(value):
                        write(line,x-5 if len(value)==3 else x,top+header_h+n*row_h+(8+i*8 if len(value)==3 else 12+i*10),5.5 if len(value)==3 else 6.5)
                else:
                    write(value,x,top+header_h+n*row_h+18,7 if args.historical_proportional_service or args.jenyi_career or args.primary_jel or args.career or args.concurrent or args.early_ceilings or args.early_jenyi or args.early_jel or args.oldest_jel or args.daily_ceilings or args.reported_bases or args.historical_bases or args.transition_bases or args.early_sole_proprietor or args.sole_proprietor_bases or args.capped_bases or args.capped_concurrent or args.concurrent_career or args.gyes_career or args.isolated_benefit or args.mixed_benefit else 8)


if args.concurrent:
    title(1)
    write('HATÁROZAT – kizárólag kitalált adatokkal',421,100,16)
    write('A 2019.01.01. és 2019.12.31. dátum közötti időszakra vonatkozóan Ön összesen',421,180,9)
    write('1 év 0 nap nyugdíjjogosultság elbírálásához figyelembe vehető szolgálati idővel',421,195,9)
    c.showPage()
    title(2)
    write('Biztosítási jogviszonyok/korkedvezményes időszakok',421,70,12)
    table('insurance',100,[[1,'2019.01.01.','2019.12.31.','Minta A','Munkaviszony',365,'N',None,'N',None,0],
                          [2,'2019.04.01.','2019.09.30.','Minta B','Egyéni vállalkozó',183,'N',None,'N',None,0]])
    c.showPage()
    title(3)
    write('Jövedelmi adatok/munkabérrel ellátatlan időszakok',421,70,12)
    table('earnings',100,[[1,'2019.01.01.','2019.12.31.',None,'Minta A','Munkaviszony',1500000,0,0,0,0,0,None],
                          [2,'2019.02.01.','2019.02.05.',5,None,'Táppénz',None,None,None,None,None,None,None],
                          [3,'2019.04.01.','2019.09.30.',None,'Minta B','Egyéni vállalkozó',None,0,0,0,0,300000,None]])
    c.showPage()
    c.save()
    raise SystemExit(0)

if args.historical_proportional_service or args.early_ceilings or args.daily_ceilings or args.early_jenyi or args.early_jel or args.oldest_jel or args.early_sole_proprietor:
    # Historical ceiling and matched JENYI probes. Not actual historical payroll.
    title(1)
    write('HATÁROZAT – kizárólag kitalált adatokkal',421,100,16)
    if args.historical_proportional_service:
        early = [('1997.01.01.','1997.12.31.',365,102000)]
        gross_overrides = {2006: 375000, 2013: 588000}
    elif args.daily_ceilings:
        early = [('1994.01.01.','1994.12.31.',365,1000000),
                 ('1996.01.01.','1996.12.31.',366,1000000),
                 ('1999.07.01.','1999.12.31.',184,2000000)]
        gross_overrides = {2012: 9000000, 2013: 9000000}
    elif args.early_sole_proprietor:
        early = [('1992.03.01.','1992.12.31.',306,480000),
                 ('1993.01.01.','1993.12.31.',365,900000),
                 ('1995.04.01.','1995.06.30.',91,225000),
                 ('1996.01.01.','1996.12.31.',366,900000)]
        gross_overrides = {}
    elif args.oldest_jel:
        early = [('1989.07.01.','1989.12.31.',184,120000),
                 ('1990.01.01.','1990.12.31.',365,240000),
                 ('1991.01.01.','1991.12.31.',365,200000)]
        gross_overrides = {}
    elif args.early_jel:
        early = [('1992.01.01.','1992.02.29.',60,40000),
                 ('1992.03.01.','1992.12.31.',306,750000),
                 ('1993.01.01.','1993.12.31.',365,915000),
                 ('1994.01.01.','1994.12.31.',365,912500),
                 ('1995.01.01.','1995.12.31.',365,600000)]
        gross_overrides = {}
    elif args.early_jenyi:
        early = [('1992.01.01.','1992.02.29.',60,100000),
                 ('1992.03.01.','1992.12.31.',306,700000),
                 ('1993.01.01.','1993.12.31.',365,865000)]
        gross_overrides = {}
    else:
        early = [('1992.01.01.','1992.02.29.',60,100000),
                 ('1992.03.01.','1992.12.31.',306,800000),
                 ('1993.01.01.','1993.12.31.',365,950000)]
        gross_overrides = {}
    records = early + [(f'{y}.01.01.',f'{y}.12.31.',365+calendar.isleap(y),gross_overrides.get(y,3600000)) for y in range(2006,2026)]
    service_years, service_days = divmod(sum(row[2] for row in records),365)
    write(f'A {records[0][0]} és 2025.12.31. dátum közötti időszakra vonatkozóan Ön összesen',421,180,9)
    write(f'{service_years} év {service_days} nap nyugdíjjogosultság elbírálásához figyelembe vehető szolgálati idővel',421,195,9)
    c.showPage()
    page = 2
    for kind in ('insurance','earnings'):
        for offset in range(0,len(records),10):
            title(page)
            write('Biztosítási jogviszonyok/korkedvezményes időszakok' if kind == 'insurance' else 'Jövedelmi adatok/munkabérrel ellátatlan időszakok',421,70,12)
            rows = []
            for serial,(start,end,days,gross) in enumerate(records[offset:offset+10],offset+1):
                common = [serial,start,end]
                jel = (args.early_jel or args.oldest_jel) and serial <= len(early)
                sole = args.early_sole_proprietor and serial <= len(early)
                if kind == 'insurance':
                    rows.append(common+['Minta Z','Egyéni vállalkozó' if sole else 'Kft. tag' if jel else 'Munkaviszony',days,'N',None,'N',None,0])
                elif sole:
                    rows.append(common+[None,'Minta Z','Egyéni vállalkozó',None,0,0,0,0,gross,None])
                elif jel:
                    role = ('Társas vállalkozás', 'biztosított (főfoglalkozású)', 'tagja (JEL)')
                    rows.append(common+[None,'Minta Z',role,None,0,0,0,0,gross,None])
                else:
                    jenyi = args.early_jenyi and serial in (2, 3)
                    role = ('Munkaviszony és egyéb', 'biztosítási', 'jogviszony (JENYI)') if jenyi else 'Munkaviszony'
                    bonus = (50000 if jenyi else 10000 if serial == 1 else 0) if args.early_jenyi else 0
                    rows.append(common+[None,'Minta Z',role,gross,bonus,0,0,0,0,0 if jenyi else None])
            table(kind,100,rows)
            c.showPage()
            page += 1
    c.save()
    raise SystemExit(0)

if args.jenyi_career or args.primary_jel or args.career or args.reported_bases or args.historical_bases or args.transition_bases or args.sole_proprietor_bases or args.capped_bases or args.capped_concurrent or args.concurrent_career or args.gyes_career or args.isolated_benefit or args.mixed_benefit:
    # All amounts and periods independently invented, no input document.
    title(1)
    write('HATÁROZAT – kizárólag kitalált adatokkal',421,100,16)
    write(f'A {1995 if args.jenyi_career else 1996 if args.primary_jel else 2006}.01.01. és 2025.12.31. dátum közötti időszakra vonatkozóan Ön összesen',421,180,9)
    service_days = 7305 + (365 if args.jenyi_career else 366 if args.primary_jel else 0) - (336 if args.contribution_floor else 0) - (122 if args.service_2020 else 0) - (276 if args.isolated_benefit == 'jobseeker' else 0)
    write(f'{service_days // 365} év {service_days % 365} nap nyugdíjjogosultság elbírálásához figyelembe vehető szolgálati idővel',421,195,9)
    c.showPage()
    page = 2
    for kind in ('insurance', 'earnings'):
        for group in range(2):
            title(page)
            write('Biztosítási jogviszonyok/korkedvezményes időszakok' if kind == 'insurance' else 'Jövedelmi adatok/munkabérrel ellátatlan időszakok',421,70,12)
            rows = []
            if args.jenyi_career and group == 0:
                common = [1, '1995.01.01.', '1995.12.31.']
                if kind == 'insurance':
                    rows.append(common + ['Minta A', 'Munkaviszony', 365, 'N', None, 'N', None, 0])
                else:
                    role = ('Munkaviszony és egyéb', 'biztosítási', 'jogviszony (JENYI)')
                    rows.append(common + [None, 'Minta A', role, 600000, 50000, 0, 0, 0, None, 0])
            if args.primary_jel and group == 0:
                common = [1, '1996.01.01.', '1996.12.31.']
                if kind == 'insurance':
                    rows.append(common + ['Minta A', 'Kft. tag', 366, 'N', None, 'N', None, 0])
                else:
                    role = ('Társas vállalkozás', 'biztosított (főfoglalkozású)', 'tagja (JEL)')
                    rows.append(common + [None, 'Minta A', role, None, 0, 0, 0, 0, 915000, None])
            for year in range(2006 + 10*group, 2016 + 10*group):
                common = [year-2005 + int(args.capped_concurrent and group == 1) + int(args.primary_jel or args.jenyi_career) + int(args.sickness_service and kind == 'earnings' and year > 2014), f'{year}.01.01.', f'{year}.12.31.']
                role = ('Munkaviszonyban', 'álló dolgozó') if year % 2 == 0 and year != 2016 else 'Munkaviszony'
                base = None
                if args.reported_bases and year in (2021, 2024):
                    role = 'Kft. tag' if year == 2021 else ('Megbízási', 'jogviszony')
                    base = 4800000 if year == 2021 else 6000000
                if args.historical_bases and year in (2013, 2019):
                    role = 'Kft. tag' if year == 2013 else ('Megbízási', 'jogviszony')
                    base = 4800000 if year == 2013 else 6000000
                if args.capped_bases and year in (2008, 2012):
                    role = 'Kft. tag' if year == 2008 else ('Megbízási', 'jogviszony')
                    base = 7137000 if year == 2008 else 4800000
                if args.sole_proprietor_bases and year in (2008, 2012):
                    role = ('Egyéni', 'vállalkozó')
                    base = 2400000 if year == 2008 else 7942200
                recognised = 365 + calendar.isleap(year)
                if args.contribution_floor and year == 2020:
                    common[1:3] = ['2020.09.01.', '2020.09.30.']
                    recognised = 30
                if args.service_2020 and year == 2020:
                    common[2] = '2020.08.31.'
                    recognised = 244
                if args.transition_bases and year == 2020:
                    common[2] = '2020.06.30.'
                    role, base, recognised = ('Megbízási', 'jogviszony'), 2100000, 182
                if args.mixed_benefit and year == 2024:
                    common[2] = '2024.03.30.'
                    role, base, recognised = ('Álláskeresési', 'járadék'), 600000, 90
                if args.isolated_benefit and year == 2024:
                    role, base = {'gyet': ('GYET', 342000), 'gyed': ('GYED', 2400000), 'jobseeker': (('Álláskeresési', 'járadék'), 600000)}[args.isolated_benefit]
                    if args.isolated_benefit == 'jobseeker':
                        common[2] = '2024.03.30.'
                        recognised = 90
                if args.gyes_career and year == 2024:
                    role = 'GYES'
                    base = 342000
                if args.split and year == 2015:
                    role = 'Munkaviszonyban'
                if kind == 'insurance':
                    rows.append(common + ['Minta Z',role,recognised,'N',None,'N',None,0])
                else:
                    rows.append(common + [None,'Minta Z',role,(16100 if args.contribution_floor and year == 2020 else 644000 if args.service_2020 and year == 2020 else 800000 if args.sickness_service and year == 2014 else 1250000 if args.proportional_service and year == 2017 else short_amount_wages.get(year, 3600000) if args.short_amount_service else 3600000) if base is None else None,0,0,0,0,base or 0,None])
                    if args.sickness_service and year == 2014:
                        rows.append([common[0]+1,'2014.08.05.','2014.09.30.',57,None,'Táppénz',None,None,None,None,None,None,None])
            if args.transition_bases and group == 1:
                common = [21, '2020.07.01.', '2020.12.31.']
                role = ('Megbízási', 'jogviszony')
                if kind == 'insurance':
                    rows.append(common + ['Minta Z', role, 184, 'N', None, 'N', None, 0])
                else:
                    rows.append(common + [None, 'Minta Z', role, None, 0, 0, 0, 0, 3900000, None])
            if args.mixed_benefit and group == 1:
                common = [21, '2024.03.31.', '2024.12.31.']
                if kind == 'insurance':
                    rows.append(common + ['Minta Z', 'Munkaviszony', 276, 'N', None, 'N', None, 0])
                else:
                    rows.append(common + [None, 'Minta Z', 'Munkaviszony', 2700000, 0, 0, 0, 0, 0, None])
            if args.capped_concurrent and group == 0:
                common = [11, '2012.04.01.', '2012.09.30.']
                role = ('Megbízási', 'jogviszony')
                if kind == 'insurance':
                    rows.append(common + ['Minta B', role, 183, 'N', None, 'N', None, 0])
                else:
                    rows.append(common + [None, 'Minta B', role, None, 0, 0, 0, 0, 4342200, None])
            if args.concurrent_career and group == 1:
                common = [21, '2019.04.01.', '2019.09.30.']
                role = ('Megbízási', 'jogviszony')
                if kind == 'insurance':
                    rows.append(common + ['Minta B', role, 183, 'N', None, 'N', None, 0])
                else:
                    rows.append(common + [None, 'Minta B', role, None, 0, 0, 0, 0, 2400000, None])
                    rows.append([22,'2019.02.01.','2019.02.05.',5,None,'Táppénz',None,None,None,None,None,None,None])
            if args.split and group == 1:
                # Continuation is descriptive only, never a second numbered record.
                continuation = [None] * (11 if kind == 'insurance' else 13)
                continuation[4 if kind == 'insurance' else 5] = 'álló dolgozó'
                rows.insert(0, continuation)
            table(kind,100,rows,variant=group==1,open_last=args.split and group==0,headerless=args.headerless and group==1)
            c.showPage()
            page += 1
    c.save()
    raise SystemExit(0)

title(1)
write('HATÁROZAT – kizárólag kitalált adatokkal',421,100,16)
write('A tesztadatok nem valós személyhez tartoznak.',421,145,11)
write('A 2004.01.01. és 2005.12.31. dátum közötti időszakra vonatkozóan Ön összesen',421,180,9)
write('2 év 1 nap nyugdíjjogosultság elbírálásához figyelembe vehető szolgálati idővel',421,195,9)
c.showPage()
title(2)
write('Biztosítási jogviszonyok/korkedvezményes időszakok',421,80,12)
table('insurance',100,[[1,'2004.01.01.','2004.12.31.','Minta A','Munkaviszony',366,'N',None,'N',None,0], [2,'2005.01.01.','2005.12.31.','Minta B','Munkaviszony',365,'N',None,'N',None,0]])
write('Jövedelmi adatok/munkabérrel ellátatlan időszakok',421,245,12)
table('earnings',265,[[1,'2004.01.01.','2004.12.31.',None,'Minta A','Munkaviszony',123456,0,None,0,0,0,12345],[None,None,None,None,None,'folytatás',None,None,None,None,None,None,None]])
c.showPage()
title(3)
table('earnings',100,[[None,None,None,None,None,'folytatás',None,None,None,None,None,None,None],[2,'2004.02.01.','2004.02.03.',3,None,'Táppénz',None,None,None,None,None,None,None],[3,'2005.01.01.','2005.12.31.',None,'Minta B','Munkaviszony',234567,1234,0,0,0,0,23456]])
write('*** Munkabérrel ellátatlan napok száma',421,300,10)
c.showPage()
c.save()
