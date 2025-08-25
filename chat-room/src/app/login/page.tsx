'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { UserLoginArgs, UserLoginRes, ApiResponse } from '@/types/api';

export default function LoginPage() {
  const [formData, setFormData] = useState<UserLoginArgs>({
    user: '',
    passWord: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const router = useRouter();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // 清除错误信息
    if (error) setError('');
  };

  const validateForm = (): boolean => {
    if (!formData.user.trim()) {
      setError('用户名不能为空');
      return false;
    }
    if (!formData.passWord) {
      setError('密码不能为空');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/user/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const result: ApiResponse<UserLoginRes> = await response.json();

      if (response.ok && result.code === 0 && result.data?.status === 0) {
        // 登录成功，保存token到localStorage
        if (result.data.token) {
          localStorage.setItem('token', result.data.token);
          localStorage.setItem('username', formData.user);
        }
        
        // 跳转到聊天页面
        router.push('/chat');
      } else {
        // 登录失败
        if (result.data?.status === 1) {
          setError('用户名或密码错误');
        } else {
          setError(result.message || '登录失败，请稍后重试');
        }
      }
    } catch (err) {
      setError('网络错误，请检查网络连接');
      console.error('登录错误:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: 20
    }}>
      <div style={{ 
        background: '#fff', 
        padding: 40, 
        borderRadius: 16, 
        boxShadow: '0 8px 32px rgba(0,0,0,0.1)', 
        minWidth: 360,
        maxWidth: 400,
        width: '100%'
      }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <h1 style={{ 
            margin: '0 0 8px 0', 
            fontSize: 28, 
            fontWeight: 700, 
            color: '#333',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            登录账户
          </h1>
        </div>

        <form onSubmit={handleSubmit} style={{ width: '100%' }}>
          <div style={{ marginBottom: 20 }}>
            <label htmlFor="user" style={{ 
              display: 'block', 
              marginBottom: 8, 
              fontSize: 14, 
              fontWeight: 500, 
              color: '#333' 
            }}>
              用户名
            </label>
            <input
              id="user"
              name="user"
              type="text"
              required
              style={{ 
                width: '100%', 
                padding: '14px 16px', 
                borderRadius: 8, 
                border: '2px solid #f0f0f0', 
                fontSize: 16, 
                outline: 'none',
                transition: 'border-color 0.2s',
                boxSizing: 'border-box'
              }}
              placeholder="请输入用户名"
              value={formData.user}
              onChange={handleInputChange}
              disabled={loading}
              onFocus={(e) => e.target.style.borderColor = '#667eea'}
              onBlur={(e) => e.target.style.borderColor = '#f0f0f0'}
            />
          </div>

          <div style={{ marginBottom: 24 }}>
            <label htmlFor="passWord" style={{ 
              display: 'block', 
              marginBottom: 8, 
              fontSize: 14, 
              fontWeight: 500, 
              color: '#333' 
            }}>
              密码
            </label>
            <input
              id="passWord"
              name="passWord"
              type="password"
              required
              style={{ 
                width: '100%', 
                padding: '14px 16px', 
                borderRadius: 8, 
                border: '2px solid #f0f0f0', 
                fontSize: 16, 
                outline: 'none',
                transition: 'border-color 0.2s',
                boxSizing: 'border-box'
              }}
              placeholder="请输入密码"
              value={formData.passWord}
              onChange={handleInputChange}
              disabled={loading}
              onFocus={(e) => e.target.style.borderColor = '#667eea'}
              onBlur={(e) => e.target.style.borderColor = '#f0f0f0'}
            />
          </div>

          {error && (
            <div style={{ 
              marginBottom: 20,
              padding: 12, 
              background: '#fff2f0', 
              border: '1px solid #ffccc7', 
              borderRadius: 8,
              fontSize: 14,
              color: '#ff4d4f'
            }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <svg style={{ width: 16, height: 16, marginRight: 8, color: '#ff4d4f' }} viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                {error}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{ 
              width: '100%', 
              padding: '14px 16px', 
              borderRadius: 8, 
              border: 'none', 
              background: loading ? '#ccc' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
              color: '#fff', 
              fontWeight: 600, 
              fontSize: 16, 
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s',
              boxSizing: 'border-box',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {loading ? (
              <>
                <div style={{
                  width: 16,
                  height: 16,
                  border: '2px solid #ffffff30',
                  borderTop: '2px solid #ffffff',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite',
                  marginRight: 8
                }} />
                登录中...
              </>
            ) : (
              '登录'
            )}
          </button>

          <div style={{ 
            marginTop: 24, 
            textAlign: 'center', 
            fontSize: 14, 
            color: '#666' 
          }}>
            没有账户？{' '}
            <Link href="/register" style={{ color: '#667eea', textDecoration: 'none', fontWeight: 500 }}>
              立即注册
            </Link>
          </div>
        </form>

        <style jsx>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    </div>
  );
}
