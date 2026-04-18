// frontend/src/pages/dev-tools/ApiExplorer.tsx
import React, { useState, useContext, useEffect } from 'react';
import * as API from '@/api';
import { AuthContext } from '@/context/AuthContext';

type ApiModuleName = keyof typeof API;
type ApiMethodName = string;

const ApiExplorer: React.FC = () => {
    const { user, login, logout } = useContext(AuthContext);
    const [selectedModule, setSelectedModule] = useState<ApiModuleName>('AuthAPI');
    const [selectedMethod, setSelectedMethod] = useState<ApiMethodName>('');
    const [params, setParams] = useState<string>('{}');
    const [response, setResponse] = useState<any>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    // Login form states
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(false);
    const [loginError, setLoginError] = useState('');

    const modules = Object.keys(API) as ApiModuleName[];
    const methods = selectedModule ? Object.keys(API[selectedModule]) : [];

    // Load remembered identifier
    useEffect(() => {
        const savedIdentifier = localStorage.getItem('rememberedIdentifier');
        if (savedIdentifier) {
            setIdentifier(savedIdentifier);
            setRememberMe(true);
        }
    }, []);

    const handleApiCall = async () => {
        setLoading(true);
        setError(null);
        setResponse(null);

        try {
            if (!selectedMethod) throw new Error('Please select a method');

            const func = (API[selectedModule] as any)[selectedMethod];
            if (typeof func !== 'function') throw new Error('Selected method is not a function');

            let parsedParams: any = {};
            try {
                parsedParams = params ? JSON.parse(params) : {};
            } catch {
                throw new Error('Invalid JSON in params');
            }

            const res = await func(parsedParams);

            // Nếu res là Blob (file download)
            if (res instanceof Blob) {
                const url = URL.createObjectURL(res);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'export.csv';
                a.click();
                URL.revokeObjectURL(url);
                setResponse({ message: 'File downloaded' });
            } else {
                setResponse(res);
            }
        } catch (err: any) {
            setError(err.message || 'Unknown error');
        } finally {
            setLoading(false);
        }
    };

    const handleLoginSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoginError('');
        if (!identifier || !password) return;

        try {
            await login({ identifier, password });
            if (rememberMe) {
                localStorage.setItem('rememberedIdentifier', identifier);
            } else {
                localStorage.removeItem('rememberedIdentifier');
            }
            alert('Logged in successfully!');
        } catch (err: any) {
            setLoginError(err.response?.data?.message || 'Login failed. Please check credentials.');
        }
    };

    return (
        <div style={{ padding: 20, fontFamily: 'sans-serif' }}>
            <h2>API Explorer</h2>

            {/* Login / Logout */}
            <div style={{ marginBottom: 20 }}>
                {user ? (
                    <>
                        <span>Logged in as: <strong>{user.username}</strong></span>
                        <button style={{ marginLeft: 10 }} onClick={logout}>Logout</button>
                    </>
                ) : (
                    <form onSubmit={handleLoginSubmit} style={{ marginBottom: 20 }}>
                        <input
                            type="text"
                            placeholder="Username or Email"
                            value={identifier}
                            onChange={(e) => setIdentifier(e.target.value)}
                            required
                            style={{ marginRight: 8, padding: 4 }}
                        />
                        <input
                            type="password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            style={{ marginRight: 8, padding: 4 }}
                        />
                        <label style={{ marginRight: 8 }}>
                            <input
                                type="checkbox"
                                checked={rememberMe}
                                onChange={(e) => setRememberMe(e.target.checked)}
                                style={{ marginRight: 4 }}
                            />
                            Remember me
                        </label>
                        <button type="submit">Login</button>
                        {loginError && <div style={{ color: 'red', marginTop: 4 }}>{loginError}</div>}
                    </form>
                )}
            </div>

            {/* Module selector */}
            <div style={{ marginBottom: 10 }}>
                <label>Module: </label>
                <select
                    value={selectedModule}
                    onChange={(e) => {
                        setSelectedModule(e.target.value as ApiModuleName);
                        setSelectedMethod('');
                        setParams('{}');
                        setResponse(null);
                        setError(null);
                    }}
                >
                    {modules.map((mod) => (
                        <option key={mod} value={mod}>{mod}</option>
                    ))}
                </select>
            </div>

            {/* Method selector */}
            <div style={{ marginBottom: 10 }}>
                <label>Method: </label>
                <select
                    value={selectedMethod}
                    onChange={(e) => setSelectedMethod(e.target.value)}
                >
                    <option value="">-- Select Method --</option>
                    {methods.map((m) => (
                        <option key={m} value={m}>{m}</option>
                    ))}
                </select>
            </div>

            {/* Params input */}
            <div style={{ marginBottom: 10 }}>
                <label>Params (JSON): </label><br />
                <textarea
                    value={params}
                    onChange={(e) => setParams(e.target.value)}
                    rows={5}
                    cols={50}
                    placeholder='e.g. { "id": 1 }'
                />
            </div>

            {/* Call API button */}
            <button onClick={handleApiCall} disabled={loading || !selectedMethod}>
                {loading ? 'Calling...' : 'Call API'}
            </button>

            {/* Error display */}
            {error && <div style={{ color: 'red', marginTop: 10 }}>Error: {error}</div>}

            {/* Response display */}
            {response && (
                <div style={{ marginTop: 10 }}>
                    <h4>Response:</h4>
                    <pre style={{ background: '#f0f0f0', padding: 10 }}>
                        {JSON.stringify(response, null, 2)}
                    </pre>
                </div>
            )}

            {/* Available methods */}
            <div style={{ marginTop: 20 }}>
                <h4>Available Methods in {selectedModule}:</h4>
                <ul>
                    {methods.map((m) => <li key={m}>{m}</li>)}
                </ul>
            </div>
        </div>
    );
};

export default ApiExplorer;