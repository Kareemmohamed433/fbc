from flask import Blueprint, request, jsonify
from datetime import datetime
from app.config.extensions import db
from app.core.permissions import admin_required
from app.core.exceptions import ValidationError, NotFoundError
from app.models.admin_task import AdminTask
from app.models.user import User
from app.models.audit_log import AuditLog

admin_tasks_bp = Blueprint('admin_tasks', __name__)

@admin_tasks_bp.route('/', methods=['GET'])
@admin_required
def list_tasks(current_user):
    status = request.args.get('status', '').strip()
    priority = request.args.get('priority', '').strip()
    assigned_to = request.args.get('assignedTo', '').strip()

    query = AdminTask.query
    if status:
        query = query.filter_by(status=status)
    if priority:
        query = query.filter_by(priority=priority)
    if assigned_to:
        query = query.filter_by(assigned_to_user_id=assigned_to)

    tasks = query.order_by(AdminTask.created_at.desc()).all()
    return jsonify({
        'tasks': [t.to_dict() for t in tasks]
    })

@admin_tasks_bp.route('/', methods=['POST'])
@admin_required
def create_task(current_user):
    data = request.get_json() or {}
    title = data.get('title', '').strip()
    description = data.get('description', '')
    customer_id = data.get('customerId')
    assessment_id = data.get('assessmentId')
    assigned_to_user_id = data.get('assignedToUserId')
    priority = data.get('priority', 'normal')
    due_date_str = data.get('dueDate')

    if not title:
        raise ValidationError("Task title is required")

    due_date = None
    if due_date_str:
        try:
            due_date = datetime.fromisoformat(due_date_str)
        except Exception:
            pass

    task = AdminTask(
        title=title,
        description=description,
        customer_id=customer_id,
        assessment_id=assessment_id,
        assigned_to_user_id=assigned_to_user_id,
        created_by_user_id=current_user.id,
        priority=priority,
        status='pending',
        due_date=due_date
    )
    db.session.add(task)
    db.session.commit()

    return jsonify({
        'message': "Task created successfully",
        'task': task.to_dict()
    }), 201

@admin_tasks_bp.route('/<task_id>', methods=['PUT'])
@admin_required
def update_task(current_user, task_id):
    task = AdminTask.query.get(task_id)
    if not task:
        raise NotFoundError("Task not found")

    data = request.get_json() or {}
    if 'status' in data:
        task.status = data['status']
    if 'priority' in data:
        task.priority = data['priority']
    if 'assignedToUserId' in data:
        task.assigned_to_user_id = data['assignedToUserId']
    if 'dueDate' in data and data['dueDate']:
        try:
            task.due_date = datetime.fromisoformat(data['dueDate'])
        except Exception:
            pass

    db.session.commit()
    return jsonify({
        'message': "Task updated successfully",
        'task': task.to_dict()
    })
