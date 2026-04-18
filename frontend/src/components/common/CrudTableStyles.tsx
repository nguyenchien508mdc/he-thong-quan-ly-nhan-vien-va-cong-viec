// components/common/CrudTableStyles.tsx
export const getCrudStyles = (theme: string) => `
    .crud-container {
        min-height: 100vh;
        background: ${theme === 'dark' ? '#0f172a' : '#f1f5f9'};
        padding: 2rem;
    }

    .crud-wrapper {
        max-width: 1800px;
        margin: 0 auto;
        background: ${theme === 'dark' ? '#1e293b' : 'white'};
        border-radius: 1rem;
        overflow: hidden;
        box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    }

    .crud-header {
        padding: 1.5rem;
        background: ${theme === 'dark' ? '#0f172a' : '#f8fafc'};
        border-bottom: 1px solid ${theme === 'dark' ? '#334155' : '#e2e8f0'};
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 1rem;
    }

    .crud-title {
        font-size: 1.5rem;
        font-weight: bold;
        color: ${theme === 'dark' ? '#f1f5f9' : '#0f172a'};
    }

    .crud-actions {
        display: flex;
        gap: 1rem;
    }

    .search-box {
        display: flex;
        align-items: center;
        background: ${theme === 'dark' ? '#1e293b' : 'white'};
        border: 1px solid ${theme === 'dark' ? '#334155' : '#cbd5e1'};
        border-radius: 0.5rem;
        padding: 0.5rem 1rem;
    }

    .search-box input {
        border: none;
        outline: none;
        background: transparent;
        color: ${theme === 'dark' ? '#f1f5f9' : '#0f172a'};
        margin-left: 0.5rem;
    }

    .btn-primary {
        padding: 0.5rem 1rem;
        background: #3b82f6;
        color: white;
        border: none;
        border-radius: 0.5rem;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        transition: all 0.3s;
    }

    .btn-primary:hover {
        background: #2563eb;
        transform: translateY(-1px);
    }

    .btn-edit {
        padding: 0.375rem 0.75rem;
        background: #f59e0b;
        color: white;
        border: none;
        border-radius: 0.375rem;
        cursor: pointer;
        margin: 0.5rem 0;
    }

    .btn-delete {
        padding: 0.375rem 0.75rem;
        background: #ef4444;
        color: white;
        border: none;
        border-radius: 0.375rem;
        cursor: pointer;
    }

    .btn-view {
        padding: 0.375rem 0.75rem;
        background: #10b981;
        color: white;
        border: none;
        border-radius: 0.375rem;
        cursor: pointer;
        margin-right: 0.5rem;
    }

    .crud-table {
        width: 100%;
        overflow-x: auto;
    }

    table {
        width: 100%;
        border-collapse: collapse;
    }

    th {
        text-align: left;
        padding: 1rem;
        background: ${theme === 'dark' ? '#0f172a' : '#f8fafc'};
        color: ${theme === 'dark' ? '#94a3b8' : '#64748b'};
        font-weight: 600;
        font-size: 0.875rem;
        border-bottom: 1px solid ${theme === 'dark' ? '#334155' : '#e2e8f0'};
    }

    td {
        padding: 1rem;
        border-bottom: 1px solid ${theme === 'dark' ? '#334155' : '#e2e8f0'};
        color: ${theme === 'dark' ? '#cbd5e1' : '#334155'};
    }

    .pagination {
        padding: 1rem;
        display: flex;
        justify-content: center;
        gap: 0.5rem;
        border-top: 1px solid ${theme === 'dark' ? '#334155' : '#e2e8f0'};
    }

    .page-btn {
        padding: 0.5rem 0.75rem;
        background: ${theme === 'dark' ? '#1e293b' : 'white'};
        border: 1px solid ${theme === 'dark' ? '#334155' : '#cbd5e1'};
        border-radius: 0.375rem;
        cursor: pointer;
        color: ${theme === 'dark' ? '#cbd5e1' : '#334155'};
    }

    .page-btn.active {
        background: #3b82f6;
        color: white;
        border-color: #3b82f6;
    }

    .page-dots {
        padding: 0.5rem 0.25rem;
        color: ${theme === 'dark' ? '#94a3b8' : '#64748b'};
    }

    /* Modal */
    .modal-overlay {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0,0,0,0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1000;
    }

    .modal-content {
        background: ${theme === 'dark' ? '#1e293b' : 'white'};
        border-radius: 1rem;
        width: 90%;
        max-width: 800px;
        max-height: 90vh;
        overflow-y: auto;
    }

    .modal-header {
        padding: 1.5rem;
        border-bottom: 1px solid ${theme === 'dark' ? '#334155' : '#e2e8f0'};
        display: flex;
        justify-content: space-between;
        align-items: center;
    }

    .modal-title {
        font-size: 1.25rem;
        font-weight: bold;
        color: ${theme === 'dark' ? '#f1f5f9' : '#0f172a'};
    }

    .close-btn {
        background: none;
        border: none;
        cursor: pointer;
        color: ${theme === 'dark' ? '#94a3b8' : '#64748b'};
    }

    .modal-body {
        padding: 1.5rem;
    }

    .form-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
        gap: 1rem;
    }

    .form-group {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
    }

    .form-group label {
        font-size: 0.875rem;
        font-weight: 500;
        color: ${theme === 'dark' ? '#cbd5e1' : '#334155'};
    }

    .crud-input,
    .crud-select,
    .crud-textarea {
        padding: 0.5rem;
        border: 1px solid ${theme === 'dark' ? '#334155' : '#cbd5e1'};
        border-radius: 0.375rem;
        background: ${theme === 'dark' ? '#0f172a' : 'white'};
        color: ${theme === 'dark' ? '#f1f5f9' : '#0f172a'};
    }

    .modal-footer {
        padding: 1.5rem;
        border-top: 1px solid ${theme === 'dark' ? '#334155' : '#e2e8f0'};
        display: flex;
        justify-content: flex-end;
        gap: 1rem;
    }

    .btn-save {
        padding: 0.5rem 1rem;
        background: #10b981;
        color: white;
        border: none;
        border-radius: 0.5rem;
        cursor: pointer;
    }

    .btn-cancel {
        padding: 0.5rem 1rem;
        background: #6b7280;
        color: white;
        border: none;
        border-radius: 0.5rem;
        cursor: pointer;
    }

    .btn-back {
        border: none;
        background: transparent;
        color: #334155;
        font-size: 15px;
        font-weight: 500;
        cursor: pointer;
        padding: 10px 14px;
        border-radius: 10px;
        display: flex;
        align-items: center;
        gap: 6px;
        height: 40px;
        transition: 0.2s;
    }

    .file-list a {
        display: block;
        color: #2563eb;
        text-decoration: none;
        margin: 2px 0;
    }

    .file-list a:hover {
        text-decoration: underline;
    }   

    .multi-select-cell {
        display: block;
        max-width: 200px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    @media (max-width: 768px) {
        .crud-container {
            padding: 1rem;
        }
        
        .form-grid {
            grid-template-columns: 1fr;
        }
    }
`;