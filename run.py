"""
F.B.C CONSULTING — Root Runner Delegation
Delegates execution directly to backend/run.py ensuring consistent directory and environment.
"""
import sys
import os
import runpy

root_dir = os.path.dirname(os.path.abspath(__file__))
backend_dir = os.path.join(root_dir, 'backend')
backend_run = os.path.join(backend_dir, 'run.py')

if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

if __name__ == '__main__':
    runpy.run_path(backend_run, run_name='__main__')
