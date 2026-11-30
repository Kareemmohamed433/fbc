from app.models.report import Report
from app.models.report_analysis import ReportAnalysis
from app.models.assessment import Assessment
from app.core.exceptions import NotFoundError, ForbiddenError

class ReportService:

    @staticmethod
    def get_client_reports(user_id: str):
        """
        Retrieve published and approved reports for the authenticated client.
        Strictly excludes internal drafts or unapproved reports.
        """
        reports = Report.query.filter(
            Report.user_id == user_id,
            Report.approval_status.in_(['approved', 'delivered']),
            Report.status.in_(['completed', 'published', 'analyzed'])
        ).order_by(Report.created_at.desc()).all()
        return [r.to_dict() for r in reports]

    @staticmethod
    def get_report_detail(user_id: str, report_id: str):
        report = Report.query.filter_by(id=report_id, user_id=user_id).first()
        if not report or report.approval_status not in ('approved', 'delivered'):
            raise NotFoundError("Report not found or permission denied")
        data = report.to_dict()
        analysis = ReportAnalysis.query.filter_by(report_id=report.id).order_by(ReportAnalysis.created_at.desc()).first()
        data['analysis'] = analysis.to_dict() if analysis and analysis.status == 'completed' else None
        return data

    @staticmethod
    def get_report_analysis(user_id: str, report_id: str):
        report = Report.query.filter_by(id=report_id, user_id=user_id).first()
        if not report or report.approval_status not in ('approved', 'delivered'):
            raise NotFoundError("Report not found or not yet approved")
        
        analysis = ReportAnalysis.query.filter_by(report_id=report.id).order_by(ReportAnalysis.created_at.desc()).first()
        if not analysis or analysis.status != 'completed':
            raise NotFoundError("AI analysis not available for this report")
        
        return analysis.to_dict()
