'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { UserRegisArgs, UserRegisRes, ApiResponse } from '@/types/api';

export default function RegisterPage() {
  const [formData, setFormData] = useState<UserRegisArgs>({
    user: '',
    passWord: ''
  });
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  
  const router = useRouter();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === 'confirmPassword') {
      setConfirmPassword(value);
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
    // 清除错误信息
    if (error) setError('');
  };

  const validateForm = (): boolean => {
    if (!formData.user.trim()) {
      setError('用户名不能为空');
      return false;
    }
    if (formData.user.length < 3) {
      setError('用户名长度不能少于3个字符');
      return false;
    }
    if (!formData.passWord) {
      setError('密码不能为空');
      return false;
    }
    if (formData.passWord.length < 6) {
      setError('密码长度不能少于6个字符');
      return false;
    }
    if (formData.passWord !== confirmPassword) {
      setError('两次输入的密码不一致');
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
      const response = await fetch('/api/user/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const result: ApiResponse<UserRegisRes> = await response.json();

      if (response.ok && result.code === 0) {
        setSuccess(true);
        setTimeout(() => {
          router.push('/login');
        }, 2000);
      } else {
        // 根据返回的status设置不同的错误信息
        if (result.data?.status === 1) {
          setError('用户名已存在，请选择其他用户名');
        } else if (result.data?.status === 2) {
          setError(result.message || '注册失败，请稍后重试');
        } else {
          setError(result.message || '注册失败，请稍后重试');
        }
      }
    } catch (err) {
      setError('网络错误，请检查网络连接');
      console.error('注册错误:', err);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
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
          textAlign: 'center',
          maxWidth: 400,
          width: '100%'
        }}>
          <div style={{
            width: 60,
            height: 60,
            background: 'linear-gradient(135deg, #52c41a 0%, #389e0d 100%)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px'
          }}>
            <svg style={{ width: 32, height: 32, color: '#fff' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 style={{ 
            margin: '0 0 8px 0', 
            fontSize: 28, 
            fontWeight: 700, 
            color: '#333'
          }}>
            注册成功！
          </h1>
          <p style={{ margin: 0, color: '#666', fontSize: 16 }}>
            正在跳转到登录页面...
          </p>
        </div>
      </div>
    );
  }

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
            创建新账户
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

          <div style={{ marginBottom: 20 }}>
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

          <div style={{ marginBottom: 24 }}>
            <label htmlFor="confirmPassword" style={{ 
              display: 'block', 
              marginBottom: 8, 
              fontSize: 14, 
              fontWeight: 500, 
              color: '#333' 
            }}>
              确认密码
            </label>
            <input
              id="confirmPassword"
              name="confirmPassword"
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
              placeholder="请再次输入密码"
              value={confirmPassword}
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
                注册中...
              </>
            ) : (
              '注册'
            )}
          </button>

          <div style={{ 
            marginTop: 24, 
            textAlign: 'center', 
            fontSize: 14, 
            color: '#666' 
          }}>
            已有账户？{' '}
            <Link href="/login" style={{ color: '#667eea', textDecoration: 'none', fontWeight: 500 }}>
              立即登录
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
