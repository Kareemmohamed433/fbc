import io
import os
from datetime import datetime
import fitz
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

from app.models.assessment import Assessment
from app.models.assessment_question import AssessmentSection, AssessmentQuestion
from app.models.assessment_answer import AssessmentAnswer, STATUS_LABELS_AR
from app.models.user import User
from app.models.company import Company
from app.models.country import Country
from app.models.business_sector import BusinessSector
from app.core.exceptions import NotFoundError
from app.utils.arabic_helper import bidi_arabic

# Arabic status mapping
STATUS_AR_MAP = {
    'CONFIRMED': 'مؤكد',
    'ESTIMATED': 'تقديري',
    'ZERO': 'صفري (لا يوجد)',
    'UNAVAILABLE': 'غير متاح حالياً',
    'NOT_APPLICABLE': 'لا ينطبق'
}

STATUS_COLORS_HEX = {
    'CONFIRMED': 'E8F5E9',      # Soft light green
    'ESTIMATED': 'FFF8E1',      # Soft amber
    'ZERO': 'F5F5F5',           # Soft gray
    'UNAVAILABLE': 'FFEBEE',    # Soft red
    'NOT_APPLICABLE': 'EEEEEE'  # Muted gray
}

STAGE_LABELS_AR = {
    'new': 'جديد (بانتظار التعيين)',
    'assigned': 'تم تعيين المستشار',
    'in_progress': 'قيد الفحص والتحليل',
    'pending_review': 'بانتظار المراجعة والاعتماد',
    'approved': 'معتمد',
    'revision_required': 'يتطلب مراجعة العميل',
    'delivered': 'تم التسليم'
}

STATUS_LABELS_AR_ASSESSMENT = {
    'not_started': 'لم يبدأ',
    'draft': 'مسودة',
    'submitted': 'تم التقديم',
    'under_review': 'قيد المراجعة',
    'analyzing': 'قيد التحليل المالي',
    'report_prep': 'إعداد التقرير',
    'completed': 'مكتمل'
}

class ExportService:

    @staticmethod
    def export_answers_excel(assessment_id: str) -> io.BytesIO:
        assessment = Assessment.query.get(assessment_id)
        if not assessment:
            raise NotFoundError("Assessment not found")

        client = User.query.get(assessment.user_id)
        company = Company.query.get(assessment.company_id)
        sector = assessment.sector
        country = Country.query.get(company.country_id) if company and company.country_id else None
        analyst = assessment.assigned_analyst

        sections = AssessmentSection.query.filter_by(sector_id=assessment.sector_id).order_by(AssessmentSection.display_order.asc()).all()
        answers_map = {ans.question_id: ans for ans in assessment.answers}

        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "إجابات التقييم"
        
        # Enable Right-to-Left
        ws.views.sheetView[0].rightToLeft = True

        # Styles
        brand_dark_fill = PatternFill(start_color="101010", end_color="101010", fill_type="solid")
        gold_fill = PatternFill(start_color="C6A15B", end_color="C6A15B", fill_type="solid")
        card_fill = PatternFill(start_color="1E1E1E", end_color="1E1E1E", fill_type="solid")
        sec_fill = PatternFill(start_color="2A2418", end_color="2A2418", fill_type="solid")
        gray_header_fill = PatternFill(start_color="242424", end_color="242424", fill_type="solid")

        white_bold_16 = Font(name="Calibri", size=16, bold=True, color="FFFFFF")
        gold_bold_14 = Font(name="Calibri", size=13, bold=True, color="C6A15B")
        gold_bold_11 = Font(name="Calibri", size=11, bold=True, color="C6A15B")
        white_bold_11 = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
        white_regular_11 = Font(name="Calibri", size=11, color="E0E0E0")
        dark_bold_11 = Font(name="Calibri", size=11, bold=True, color="101010")
        gray_regular_10 = Font(name="Calibri", size=10, color="A0A0A0")
        black_regular_11 = Font(name="Calibri", size=11, color="111111")
        black_bold_11 = Font(name="Calibri", size=11, bold=True, color="111111")

        thin_border_side = Side(border_style="thin", color="383838")
        thin_border = Border(top=thin_border_side, bottom=thin_border_side, left=thin_border_side, right=thin_border_side)
        light_border_side = Side(border_style="thin", color="CCCCCC")
        light_border = Border(top=light_border_side, bottom=light_border_side, left=light_border_side, right=light_border_side)

        align_center = Alignment(horizontal="center", vertical="center", wrap_text=True)
        align_right = Alignment(horizontal="right", vertical="center", wrap_text=True)

        # 1. Main Header Title
        ws.merge_cells("A1:G1")
        cell_a1 = ws["A1"]
        cell_a1.value = "F.B.C CONSULTING — تقرير إجابات التقييم الاستشاري"
        cell_a1.font = white_bold_16
        cell_a1.fill = brand_dark_fill
        cell_a1.alignment = align_center
        ws.row_dimensions[1].height = 40

        ws.merge_cells("A2:G2")
        cell_a2 = ws["A2"]
        cell_a2.value = "BUILD BETTER TOMORROW  |  INSIGHT • INVESTMENT • GROWTH"
        cell_a2.font = gold_bold_11
        cell_a2.fill = brand_dark_fill
        cell_a2.alignment = align_center
        ws.row_dimensions[2].height = 24

        # 2. Metadata Cards (Rows 4-7)
        metadata = [
            ("اسم العميل:", client.full_name if client else "—", "الشركة:", company.company_name if company else "—"),
            ("القطاع:", sector.name_ar if sector else "—", "الدولة / العملة:", f"{country.name_ar if country else '—'} ({company.currency_code if company else '—'})"),
            ("حالة الفحص:", STATUS_LABELS_AR_ASSESSMENT.get(assessment.status, assessment.status), "مرحلة المراجعة:", STAGE_LABELS_AR.get(assessment.review_stage, assessment.review_stage)),
            ("المحلل المسؤول:", analyst.full_name if analyst else "لم يُعيّن بعد", "تاريخ التقديم:", assessment.submission_date.strftime('%Y-%m-%d %H:%M') if assessment.submission_date else "قيد المسودة"),
        ]

        curr_row = 4
        for left_lbl, left_val, right_lbl, right_val in metadata:
            # Col A: Left Label, Col B-C: Left Val
            ws[f"A{curr_row}"].value = left_lbl
            ws[f"A{curr_row}"].font = gold_bold_11
            ws[f"A{curr_row}"].fill = card_fill
            ws[f"A{curr_row}"].alignment = align_right

            ws.merge_cells(f"B{curr_row}:C{curr_row}")
            ws[f"B{curr_row}"].value = left_val
            ws[f"B{curr_row}"].font = white_regular_11
            ws[f"B{curr_row}"].fill = card_fill
            ws[f"B{curr_row}"].alignment = align_right

            # Col D: Right Label, Col E-G: Right Val
            ws[f"D{curr_row}"].value = right_lbl
            ws[f"D{curr_row}"].font = gold_bold_11
            ws[f"D{curr_row}"].fill = card_fill
            ws[f"D{curr_row}"].alignment = align_right

            ws.merge_cells(f"E{curr_row}:G{curr_row}")
            ws[f"E{curr_row}"].value = right_val
            ws[f"E{curr_row}"].font = white_regular_11
            ws[f"E{curr_row}"].fill = card_fill
            ws[f"E{curr_row}"].alignment = align_right

            ws.row_dimensions[curr_row].height = 24
            for col in range(1, 8):
                ws.cell(row=curr_row, column=col).border = thin_border
            curr_row += 1

        curr_row += 1  # Empty spacing row

        # 3. Table Column Headers
        headers = ["م", "المحور / القسم", "نص السؤال", "حالة الإجابة", "القيمة / الإجابة", "ملاحظات وأساس التقدير", "الوزن"]
        for col_idx, header_text in enumerate(headers, start=1):
            cell = ws.cell(row=curr_row, column=col_idx)
            cell.value = header_text
            cell.font = gold_bold_11
            cell.fill = gray_header_fill
            cell.alignment = align_center
            cell.border = thin_border
        ws.row_dimensions[curr_row].height = 28
        curr_row += 1

        # 4. Sections & Questions Data Rows
        q_counter = 1
        for sec in sections:
            # Section Header Row
            ws.merge_cells(f"A{curr_row}:G{curr_row}")
            sec_cell = ws[f"A{curr_row}"]
            sec_cell.value = f"المحور {sec.display_order}: {sec.title_ar}  (الوزن النسبي: {sec.weight_percent}%)"
            sec_cell.font = gold_bold_14
            sec_cell.fill = sec_fill
            sec_cell.alignment = align_right
            sec_cell.border = thin_border
            ws.row_dimensions[curr_row].height = 26
            curr_row += 1

            for q in sec.questions:
                ans = answers_map.get(q.id)
                ans_status = (ans.normalized_status if ans else 'UNAVAILABLE')
                status_ar = STATUS_AR_MAP.get(ans_status, ans_status)
                ans_value = (ans.answer_value if ans and ans.answer_value is not None else "—")
                notes = (ans.explanation_basis or ans.last_status_or_reason or "—") if ans else "—"

                # Status color fill
                status_color = STATUS_COLORS_HEX.get(ans_status, "FFFFFF")
                status_fill = PatternFill(start_color=status_color, end_color=status_color, fill_type="solid")

                # Col 1: Counter
                c1 = ws.cell(row=curr_row, column=1, value=q_counter)
                c1.alignment = align_center

                # Col 2: Section Title
                c2 = ws.cell(row=curr_row, column=2, value=sec.title_ar)
                c2.alignment = align_right

                # Col 3: Question Text
                c3 = ws.cell(row=curr_row, column=3, value=q.question_text_ar)
                c3.alignment = align_right

                # Col 4: Status (with badge fill)
                c4 = ws.cell(row=curr_row, column=4, value=status_ar)
                c4.alignment = align_center
                c4.fill = status_fill
                c4.font = black_bold_11

                # Col 5: Answer Value
                c5 = ws.cell(row=curr_row, column=5, value=ans_value)
                c5.alignment = align_center

                # Col 6: Notes
                c6 = ws.cell(row=curr_row, column=6, value=notes)
                c6.alignment = align_right

                # Col 7: Weight
                c7 = ws.cell(row=curr_row, column=7, value=getattr(q, 'weight', 1))
                c7.alignment = align_center

                for col in (c1, c2, c3, c5, c6, c7):
                    col.font = black_regular_11
                for col in range(1, 8):
                    ws.cell(row=curr_row, column=col).border = light_border

                ws.row_dimensions[curr_row].height = 24
                q_counter += 1
                curr_row += 1

        # Adjust column widths
        col_widths = {1: 8, 2: 24, 3: 45, 4: 20, 5: 24, 6: 35, 7: 10}
        for col_idx, width in col_widths.items():
            ws.column_dimensions[get_column_letter(col_idx)].width = width

        output = io.BytesIO()
        wb.save(output)
        output.seek(0)
        return output

    @staticmethod
    def export_answers_pdf(assessment_id: str) -> io.BytesIO:
        assessment = Assessment.query.get(assessment_id)
        if not assessment:
            raise NotFoundError("Assessment not found")

        client = User.query.get(assessment.user_id)
        company = Company.query.get(assessment.company_id)
        sector = assessment.sector
        country = Country.query.get(company.country_id) if company and company.country_id else None
        analyst = assessment.assigned_analyst

        sections = AssessmentSection.query.filter_by(sector_id=assessment.sector_id).order_by(AssessmentSection.display_order.asc()).all()
        answers_map = {ans.question_id: ans for ans in assessment.answers}

        font_path = r"C:\Windows\Fonts\arial.ttf"
        font_bold_path = r"C:\Windows\Fonts\arialbd.ttf"
        has_bold = os.path.exists(font_bold_path)

        font_regular = fitz.Font(fontfile=font_path)
        font_bold = fitz.Font(fontfile=font_bold_path if has_bold else font_path)

        doc = fitz.open()

        # Helper to setup new page with branding header & footer
        def setup_page():
            page = doc.new_page(width=595, height=842) # A4
            page.insert_font(fontname="Arial", fontfile=font_path)
            if has_bold:
                page.insert_font(fontname="Arial-Bold", fontfile=font_bold_path)
            else:
                page.insert_font(fontname="Arial-Bold", fontfile=font_path)

            # Header Dark Banner (Height: 55)
            header_rect = fitz.Rect(0, 0, 595, 55)
            page.draw_rect(header_rect, color=None, fill=(0.063, 0.063, 0.063)) # #101010

            # Gold bottom line
            page.draw_line(fitz.Point(0, 55), fitz.Point(595, 55), color=(0.776, 0.631, 0.357), width=2) # #C6A15B

            # Header English Title
            page.insert_text(fitz.Point(35, 28), "F.B.C CONSULTING", fontname="Arial-Bold", fontsize=14, color=(0.776, 0.631, 0.357))
            page.insert_text(fitz.Point(35, 42), "BUILD BETTER TOMORROW", fontname="Arial", fontsize=8, color=(0.85, 0.85, 0.85))

            # Header Arabic Title
            ar_hdr = bidi_arabic("تقرير إجابات التقييم المؤسسي")
            page.insert_text(fitz.Point(380, 35), ar_hdr, fontname="Arial-Bold", fontsize=12, color=(1, 1, 1))

            # Footer
            footer_y = 815
            page.draw_line(fitz.Point(35, footer_y), fitz.Point(560, footer_y), color=(0.8, 0.8, 0.8), width=0.5)
            page.insert_text(fitz.Point(35, footer_y + 15), "F.B.C CONSULTING — Confidential Document", fontname="Arial", fontsize=7.5, color=(0.4, 0.4, 0.4))
            p_text = bidi_arabic(f"تاريخ الإصدار: {datetime.utcnow().strftime('%Y-%m-%d')}")
            page.insert_text(fitz.Point(450, footer_y + 15), p_text, fontname="Arial", fontsize=7.5, color=(0.4, 0.4, 0.4))

            return page

        # Page 1: Cover / Summary + Start of Questions
        page = setup_page()
        y = 75

        # Metadata Card Box
        box_rect = fitz.Rect(35, y, 560, y + 105)
        page.draw_rect(box_rect, color=(0.776, 0.631, 0.357), fill=(0.97, 0.97, 0.97), width=1)
        
        # Metadata items
        meta_items = [
            ("اسم العميل:", client.full_name if client else "—", "الشركة:", company.company_name if company else "—"),
            ("القطاع:", sector.name_ar if sector else "—", "الدولة:", f"{country.name_ar if country else '—'} ({company.currency_code if company else '—'})"),
            ("حالة التقييم:", STATUS_LABELS_AR_ASSESSMENT.get(assessment.status, assessment.status), "المحلل المسؤول:", analyst.full_name if analyst else "لم يُعيّن بعد"),
            ("تاريخ التقديم:", assessment.submission_date.strftime('%Y-%m-%d %H:%M') if assessment.submission_date else "قيد المسودة", "معرف التقييم:", str(assessment.id)[:12] + "...")
        ]

        row_y = y + 20
        for l_lbl, l_val, r_lbl, r_val in meta_items:
            # Right side in RTL
            r_text = bidi_arabic(f"{r_lbl}  {r_val}")
            page.insert_text(fitz.Point(545 - font_regular.text_length(r_text, 8.5), row_y), r_text, fontname="Arial", fontsize=8.5, color=(0.1, 0.1, 0.1))
            
            l_text = bidi_arabic(f"{l_lbl}  {l_val}")
            page.insert_text(fitz.Point(280 - font_regular.text_length(l_text, 8.5), row_y), l_text, fontname="Arial", fontsize=8.5, color=(0.1, 0.1, 0.1))
            row_y += 22

        y += 120

        # Section and Questions loop
        q_idx = 1
        for sec in sections:
            # Check if we need a new page for Section Banner (need at least 70 pt)
            if y > 730:
                page = setup_page()
                y = 75

            # Section Banner
            sec_rect = fitz.Rect(35, y, 560, y + 24)
            page.draw_rect(sec_rect, color=None, fill=(0.165, 0.141, 0.094)) # Dark Gold/Bronze
            sec_title_ar = bidi_arabic(f"المحور {sec.display_order}: {sec.title_ar} (الوزن: {sec.weight_percent}%)")
            page.insert_text(fitz.Point(545 - font_bold.text_length(sec_title_ar, 9.5), y + 16), sec_title_ar, fontname="Arial-Bold", fontsize=9.5, color=(0.776, 0.631, 0.357))
            y += 28

            # Table Header for Questions
            th_rect = fitz.Rect(35, y, 560, y + 18)
            page.draw_rect(th_rect, color=None, fill=(0.90, 0.90, 0.90))
            page.insert_text(fitz.Point(40, y + 13), "#", fontname="Arial-Bold", fontsize=8, color=(0.2, 0.2, 0.2))
            
            th_q = bidi_arabic("السؤال")
            page.insert_text(fitz.Point(280, y + 13), th_q, fontname="Arial-Bold", fontsize=8, color=(0.2, 0.2, 0.2))
            
            th_st = bidi_arabic("الحالة")
            page.insert_text(fitz.Point(420, y + 13), th_st, fontname="Arial-Bold", fontsize=8, color=(0.2, 0.2, 0.2))

            th_val = bidi_arabic("القيمة / الإجابة")
            page.insert_text(fitz.Point(500, y + 13), th_val, fontname="Arial-Bold", fontsize=8, color=(0.2, 0.2, 0.2))
            y += 20

            for q in sec.questions:
                if y > 760:
                    page = setup_page()
                    y = 75

                ans = answers_map.get(q.id)
                ans_status = (ans.normalized_status if ans else 'UNAVAILABLE')
                status_ar = STATUS_AR_MAP.get(ans_status, ans_status)
                ans_value = (str(ans.answer_value) if ans and ans.answer_value is not None else "—")

                # Row background (alternating)
                row_bg = (0.98, 0.98, 0.98) if q_idx % 2 == 0 else (1, 1, 1)
                row_rect = fitz.Rect(35, y, 560, y + 22)
                page.draw_rect(row_rect, color=(0.92, 0.92, 0.92), fill=row_bg, width=0.5)

                # Q#
                page.insert_text(fitz.Point(40, y + 15), str(q_idx), fontname="Arial", fontsize=8, color=(0.2, 0.2, 0.2))

                # Question text (truncated if too long to prevent overlap)
                raw_q = q.question_text_ar or ""
                if len(raw_q) > 60:
                    raw_q = raw_q[:57] + "..."
                q_text = bidi_arabic(raw_q)
                page.insert_text(fitz.Point(360 - font_regular.text_length(q_text, 8), y + 15), q_text, fontname="Arial", fontsize=8, color=(0.1, 0.1, 0.1))

                # Status
                st_text = bidi_arabic(status_ar)
                st_color = (0.1, 0.5, 0.2) if ans_status == 'CONFIRMED' else ((0.8, 0.45, 0.0) if ans_status == 'ESTIMATED' else (0.4, 0.4, 0.4))
                page.insert_text(fitz.Point(450 - font_bold.text_length(st_text, 8), y + 15), st_text, fontname="Arial-Bold", fontsize=8, color=st_color)

                # Value
                val_text = bidi_arabic(ans_value[:25] if len(ans_value) > 25 else ans_value)
                page.insert_text(fitz.Point(545 - font_regular.text_length(val_text, 8), y + 15), val_text, fontname="Arial", fontsize=8, color=(0.1, 0.1, 0.1))

                y += 22
                q_idx += 1

            y += 12 # spacing between sections

        # Add Page numbers at bottom of each page
        total_pages = len(doc)
        for i, p in enumerate(doc):
            p_num = f"Page {i + 1} of {total_pages}"
            p.insert_text(fitz.Point(270, 830), p_num, fontname="Arial", fontsize=7.5, color=(0.5, 0.5, 0.5))

        output = io.BytesIO()
        doc.save(output)
        output.seek(0)
        return output
