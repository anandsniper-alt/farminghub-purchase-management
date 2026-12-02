import sys,json,io,datetime,html
report=json.load(sys.stdin);view=report['filters'].get('view','batches');models=view=='models';dashboard=view in ('categories','items')
snapshot=report.get('snapshot') or {};source=snapshot.get('source') or {}
signed_values=snapshot.get('valueBasis')=='signed'
show_estimate=signed_values or (report.get('coverage') or {}).get('hasEstimateAdjustment',False)
batch_columns=[('productGroup','Item group'),('masterCode','Master code'),('brandCode','Brand code'),('itemName','Item name / model'),('batch','Barcode / batch'),('warehouse','Warehouse'),('unit','Unit'),('quantity','Closing quantity'),('assignedRo','Assigned RO'),('originalRo','Recorded RO'),('priceRo','Price-reference RO'),('invoice','Invoice'),('supplier','Supplier'),('usdUnit','USD per unit'),('originalRate','Original INR per USD'),('originalInrUnit','Original landing INR per unit'),('interestInrUnit','Interest INR per unit'),('rentInrUnit','Rent INR per unit'),('dutyInrUnit','Duty addition INR per unit'),('revisedRate','Revised INR per USD'),('revisedInrUnit','Revised INR per unit'),('changePercent','Change percent'),('status','Status'),('rentExcluded','Approved rent exclusion'),('quantityOnly','Quantity-only stock'),('inwardDate','Warehouse inward date'),('importDate','Import-age date proxy'),('sourceSheet','Source sheet'),('sourceRow','Source row'),('calcId','Calculation ID'),('sourceEvidence','Cost evidence'),('matchBasis','RO matching basis'),('validationConcerns','Review notes'),('motorOriginalInrUnit','Separate historical motor INR'),('saleSetOriginalInrUnit','Historical sale-set original INR')]
model_columns=[('productGroup','Item group'),('masterCode','Master code'),('itemName','Item name / model'),('brand','Brands'),('warehouse','Warehouses'),('unit','Unit'),('netQuantity','Net closing quantity'),('positiveQuantity','Positive quantity'),('negativeQuantity','Negative adjustments'),('averageUsd','Weighted USD'),('originalRate','Original INR per USD'),('originalAverage','Original average INR'),('originalPricedQuantity','Original priced quantity'),('originalPendingQuantity','Original pending quantity'),('revisedRate','Revised INR per USD'),('revisedAverage','Revised average INR'),('revisedPricedQuantity','Revised priced quantity'),('revisedPendingQuantity','Revised pending quantity'),('comparisonQuantity','Compared quantity'),('comparisonOriginalAverage','Original average on compared stock'),('comparisonRevisedAverage','Revised average on compared stock'),('changePercent','Change percent on same stock'),('quantityOnlyQuantity','Quantity-only stock'),('rentExcludedQuantity','Approved rent-excluded quantity')]
model_columns += [('importBatchCount','Import batches (ROs)'),('importRos','Purchase RO numbers'),('roPendingQuantity','RO pending quantity')]
batch_columns += [('purchaseRo','Purchase RO'),('roAssignmentStatus','RO assignment status')]
dashboard_columns=[('productGroup','Category')]+([('brandCode','Item code'),('itemName','Item name'),('masterCode','Master code'),('brand','Brands'),('warehouse','Warehouses')] if view=='items' else [('itemCount','Item identities')])+[('unit','Unit'),('averageUsd','Weighted USD per unit'),('originalRate','Landing INR per USD'),('originalAverage','Landing INR per unit'),('revisedAverage','Revised INR per unit'),('netQuantity','Closing quantity'),('stockDate','Closing stock date'),('costDate','Cost date'),('positiveQuantity','Positive quantity'),('negativeQuantity','Negative adjustments'),('quantityOnlyQuantity','Quantity-only quantity'),('originalPricedQuantity','Landing priced quantity'),('originalPendingQuantity','Landing pending quantity'),('revisedPricedQuantity','Revised priced quantity'),('revisedPendingQuantity','Revised pending quantity'),('breakup.quantity','Breakup priced quantity'),('breakup.originalAverage','Breakup base INR per unit'),('breakup.interestAverage','Breakup interest INR per unit'),('breakup.rentAverage','Breakup applied rent INR per unit'),('breakup.dutyAverage','Breakup duty INR per unit'),('breakup.revisedAverage','Breakup revised INR per unit'),('breakup.rentExcludedQuantity','Breakup rent-excluded quantity'),('importBatchCount','Import batches (ROs)'),('importRos','Purchase RO numbers'),('roPendingQuantity','RO pending quantity')]
columns=dashboard_columns if dashboard else model_columns if models else batch_columns
def insert_after(columns,key,extra):
 index=next(i for i,(field,_) in enumerate(columns) if field==key)
 columns[index+1:index+1]=extra
if show_estimate:
 if dashboard:
  insert_after(columns,'breakup.dutyAverage',[('breakup.estimateAdjustmentAverage','Breakup estimate-basis adjustment INR per unit')])
 elif models:
  columns.append(('breakup.estimateAdjustmentAverage','Breakup estimate-basis adjustment INR per unit'))
 else:
  insert_after(columns,'dutyInrUnit',[('estimateAdjustmentInrUnit','Estimate-basis adjustment INR per unit')])
group_values=[('originalValue','Covered landed closing value INR'),('revisedValue','Covered revised closing value INR')]
pending_net=[('originalPendingNetQuantity','Landed cost pending, net quantity'),('revisedPendingNetQuantity','Revised cost pending, net quantity')]
if signed_values:
 if dashboard or models:
  insert_after(columns,'revisedAverage',group_values)
  insert_after(columns,'averageUsd',[('usdPricedQuantity','USD-priced quantity')])
  insert_after(columns,'revisedPendingQuantity',pending_net)
  columns[:]=[(key,label+' (positive stock)' if key in ('originalPendingQuantity','revisedPendingQuantity') else label) for key,label in columns]
 else:
  insert_after(columns,'revisedInrUnit',[('originalExtendedValue','Covered landed closing value INR'),('revisedExtendedValue','Covered revised closing value INR')])
  columns += [('baseStatus','Original cost status'),('revisedStatus','Revised cost status'),('costBasis','Costing basis'),('recordedValue','Value recorded in source (reference)')]
meta='Closing stock: '+snapshot.get('stockDate','Pending')+' | Costs: '+snapshot.get('costDate','Pending')+' | Before GST | Physical stock'
coverage_note='Covered values include signed quantities with an available price, including negative adjustments. Quantity-only stock has no covered value.'
def n(v):return 'Pending' if v is None else f'{v:,.2f}'
def covered_totals():
 summary=report['summary']
 return f"Covered landed closing value INR {n(summary.get('originalCoveredValue'))} | Covered revised closing value INR {n(summary.get('revisedCoveredValue'))}"
filter_text='; '.join(str(k)+': '+str(v) for k,v in report['filters'].items() if k not in ['page','pageSize','sort','direction'] and v!='')
def row_value(row,key):
 if key in ('stockDate','costDate'):return snapshot.get(key)
 value=row
 for part in key.split('.'):
  if not isinstance(value,dict):return None
  value=value.get(part)
 return value
def cell_value(value):
 if isinstance(value,list):value='; '.join(str(v) for v in value)
 if isinstance(value,str) and value.lstrip().startswith(('=','+','-','@')):return "'"+value
 return value
if sys.argv[1]=='xlsx':
 from openpyxl import Workbook
 from openpyxl.styles import Font,PatternFill,Alignment
 from openpyxl.worksheet.table import Table,TableStyleInfo
 from openpyxl.utils import get_column_letter
 w=Workbook();s=w.active;s.title={'models':'Model costs','categories':'Category costs','items':'Item costs'}.get(view,'Batch costs');s.append(['LAE closing stock costing']);s.append([meta]);s.append(['Filters: '+filter_text]);s.append(['Source: '+source.get('filename','')+' | SHA256: '+source.get('sha256','')]);s.append(['Averages exclude missing prices and non-positive quantity. Approved rent exclusions stay visible. Breakup components share revised-priced coverage. '+(coverage_note if signed_values else 'Landing averages can cover more stock.')]);s.append([v for _,v in columns])
 for row in report['rows']:s.append([cell_value(row_value(row,k)) for k,_ in columns])
 for c in s[6]:c.fill=PatternFill('solid',fgColor='204321');c.font=Font(color='FFFFFF',bold=True);c.alignment=Alignment(wrap_text=True,vertical='center')
 s.row_dimensions[6].height=44;s.freeze_panes='F7';s.sheet_view.showGridLines=False;s.auto_filter.ref='A6:'+get_column_letter(len(columns))+str(max(6,s.max_row))
 if report['rows']:
  table=Table(displayName='ClosingStockCosting',ref=s.auto_filter.ref);table.tableStyleInfo=TableStyleInfo(name='TableStyleMedium4',showRowStripes=True);s.add_table(table)
 for i,(key,label) in enumerate(columns,1):s.column_dimensions[get_column_letter(i)].width=34 if key in ['itemName','warehouse','batch'] else 46 if key in ['sourceEvidence','matchBasis','validationConcerns','costBasis'] else 20
 for row in s.iter_rows(min_row=7):
  for c in row:
   if isinstance(c.value,(int,float)) and not isinstance(c.value,bool):c.number_format='#,##0.00'
 s.print_title_rows='1:6';s.sheet_properties.pageSetUpPr.fitToPage=True;s.page_setup.orientation='landscape';s.page_setup.paperSize=s.PAPERSIZE_A3;s.page_setup.fitToWidth=1;s.page_setup.fitToHeight=0
 t=w.create_sheet('Selected totals');t.append(['Selected closing stock totals']);t.append([meta]);t.append(['Same filters as the detail sheet. Positive closing quantities weight prices.'])
 summary=report['summary']
 t.append(['Covered closing value INR','Landed',summary.get('originalCoveredValue'),'Revised',summary.get('revisedCoveredValue')] if signed_values else [])
 totals=[('unit','Unit'),('netQuantity','Net stock'),('originalAverage','Original avg INR'),('originalPricedQuantity','Original priced qty'),('originalPendingQuantity','Original pending qty'),('revisedAverage','Revised avg INR'),('revisedPricedQuantity','Revised priced qty'),('revisedPendingQuantity','Revised pending qty'),('comparisonQuantity','Compared qty'),('changePercent','Change percent / same stock')]
 totals += [('importBatchCount','Import batches (ROs)'),('roPendingQuantity','RO pending quantity')]
 if signed_values:
  totals=[(key,label+' (positive stock)' if key in ('originalPendingQuantity','revisedPendingQuantity') else label) for key,label in totals]
  totals+=group_values+pending_net
 t.append([v for _,v in totals]);
 for r in report['summary']['byUnit']:t.append([cell_value(r.get(k)) for k,_ in totals])
 t.append([]);t.append(['Warehouse']+[v for _,v in totals]);
 for r in report.get('warehouses') or []:t.append([cell_value(r['warehouse'])]+[cell_value(r.get(k)) for k,_ in totals])
 t.freeze_panes='B6';t.sheet_view.showGridLines=False
 for col in range(1,len(totals)+2):t.column_dimensions[get_column_letter(col)].width=27
 for row in t:
  for c in row:
   if isinstance(c.value,(int,float)):c.number_format='#,##0.00'
 r=w.create_sheet('Import batches');r.append(['Selected import batches (distinct RO): '+str(report['summary'].get('importBatchCount',0))]);r.append([meta]);r.append(['Counts use positive-stock RO assignments; unknown or multiple assignments stay pending.']);r.append(['Purchase RO','Unit','Net closing stock','Original average INR','Revised average INR']);
 for row in report.get('importBatches') or []:r.append([cell_value(row.get('ro') or 'RO pending'),cell_value(row.get('unit')),row.get('netQuantity'),row.get('originalAverage'),row.get('revisedAverage')])
 r.freeze_panes='C5';r.auto_filter.ref='A4:E'+str(r.max_row);
 for col in range(1,6):r.column_dimensions[get_column_letter(col)].width=25
 for row in r.iter_rows(min_row=5,min_col=3,max_col=5):
  for c in row:
   if isinstance(c.value,(int,float)):c.number_format='#,##0.00'
 output=io.BytesIO();w.save(output);sys.stdout.buffer.write(output.getvalue())
elif sys.argv[1]=='pdf':
 from reportlab.lib.pagesizes import A3,landscape
 from reportlab.lib import colors
 from reportlab.lib.styles import getSampleStyleSheet,ParagraphStyle
 from reportlab.platypus import SimpleDocTemplate,Paragraph,Spacer,LongTable,TableStyle
 out=io.BytesIO();doc=SimpleDocTemplate(out,pagesize=landscape(A3),leftMargin=24,rightMargin=24,topMargin=24,bottomMargin=26);styles=getSampleStyleSheet();style=ParagraphStyle('stockcell',fontName='Helvetica',fontSize=8,leading=10);story=[Paragraph('LAE closing stock costing',styles['Title']),Paragraph(html.escape(meta),styles['Normal']),Paragraph(html.escape(filter_text),styles['Normal']),Spacer(1,8)]
 if signed_values:
  story.append(Paragraph(html.escape(covered_totals()),styles['Normal']))
  story.append(Paragraph(coverage_note,styles['Normal']))
 for r in report['summary']['byUnit']:
  pending=f"{n(r['revisedPendingQuantity'])} pending"
  pending_net_text=''
  if signed_values:
   pending+=' from positive stock'
   pending_net_text=f" Net pending quantity (landed {n(r.get('originalPendingNetQuantity'))}, revised {n(r.get('revisedPendingNetQuantity'))})."
  story.append(Paragraph(html.escape(f"{r['unit']}: net stock {n(r['netQuantity'])}; original average INR {n(r['originalAverage'])} ({n(r['originalPricedQuantity'])} priced); revised average INR {n(r['revisedAverage'])} ({n(r['revisedPricedQuantity'])} priced, {pending}).{pending_net_text} Approved rent-excluded quantity: {n(r['rentExcludedQuantity'])}."),styles['Normal']))
 story.append(Paragraph('Import batches (distinct ROs): '+str(report['summary'].get('importBatchCount',0))+'. Unknown or multiple RO assignments are excluded.',styles['Normal']));
 for r in report['summary']['byUnit']:
  story.append(Paragraph(html.escape((r.get('unit') or 'Unspecified unit')+' | Purchase ROs: '+(', '.join(r.get('importRos') or []) or 'Pending')+' | RO pending quantity: '+str(r.get('roPendingQuantity',0))),styles['Normal']))
 story.append(Spacer(1,8));keys=[('masterCode','Master'),('brandCode','Brand code'),('batch','Barcode / batch'),('warehouse','Warehouse'),('purchaseRo','Purchase RO'),('quantity','Qty'),('usdUnit','USD'),('originalInrUnit','Original INR'),('interestInrUnit','Interest'),('rentInrUnit','Rent'),('dutyInrUnit','Duty'),('revisedInrUnit','Revised INR')]
 if models:keys=[('productGroup','Group'),('masterCode','Master'),('itemName','Model / item'),('warehouse','Warehouses'),('netQuantity','Qty'),('averageUsd','Avg USD'),('originalAverage','Original avg INR'),('revisedAverage','Revised avg INR'),('revisedPendingQuantity','Pending qty')]
 if dashboard:keys=[('productGroup','Category')]+([('brandCode','Item code'),('itemName','Item name')] if view=='items' else [('itemCount','Items')])+[('unit','Unit'),('averageUsd','USD / unit'),('originalRate','Landing INR / USD'),('originalAverage','Landing INR / unit'),('revisedAverage','Revised INR / unit'),('netQuantity','Closing qty'),('revisedPricedQuantity','Revised priced qty'),('revisedPendingQuantity','Revised pending qty')]
 widths=([120]+([100,190] if view=='items' else [60])+[45,80,90,100,100,85,90,90] if dashboard else [68,80,170,150,55,55,65,85,75,65,65,95] if not models else [110,70,210,240,65,80,100,100,95])
 if show_estimate:
  keys.append(('breakup.estimateAdjustmentAverage' if dashboard or models else 'estimateAdjustmentInrUnit','Estimate-basis adj. INR'))
  widths.append(95)
 if signed_values:
  keys=[('revisedPendingNetQuantity','Revised pending net qty') if key=='revisedPendingQuantity' else (key,label) for key,label in keys]
  keys.extend([('originalValue' if dashboard or models else 'originalExtendedValue','Covered landed value INR'),('revisedValue' if dashboard or models else 'revisedExtendedValue','Covered revised value INR')])
  widths.extend([95,95])
  if not dashboard and not models:
   keys.append(('status','Costing status'))
   widths.append(115)
 def p(v):return Paragraph(html.escape('Pending' if v is None or v=='' else f'{v:,.2f}' if isinstance(v,(int,float)) else str(v)).replace('\n','<br/>'),style)
 def pdf_value(row,key):
  value=row_value(row,key)
  if key=='rentInrUnit' and row.get('rentExcluded'):return '0.00*'
  if key in ('estimateAdjustmentInrUnit','breakup.estimateAdjustmentAverage') and value is None:return '—'
  return value
 body=[[p(label) for _,label in keys]]+[[p(pdf_value(r,k)) for k,_ in keys] for r in report['rows']];scale=(landscape(A3)[0]-48)/sum(widths);table=LongTable(body,colWidths=[v*scale for v in widths],repeatRows=1);table.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),colors.HexColor('#dce8dc')),('VALIGN',(0,0),(-1,-1),'TOP'),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,colors.HexColor('#f1f5f1')]),('BOTTOMPADDING',(0,0),(-1,-1),5),('TOPPADDING',(0,0),(-1,-1),5)]));story.append(table);story.append(Spacer(1,8));story.append(Paragraph('Source: '+html.escape(source.get('filename',''))+'. Missing costs are excluded from averages. * Rent excluded under the approved unavailable-rent policy. Costs are dated; stock is not a live inventory feed.',styles['Normal']))
 def footer(canvas,document):canvas.setFont('Helvetica',8);canvas.drawRightString(landscape(A3)[0]-24,13,'Page '+str(document.page))
 doc.build(story,onFirstPage=footer,onLaterPages=footer);sys.stdout.buffer.write(out.getvalue())
else:raise ValueError('Unsupported report format')
