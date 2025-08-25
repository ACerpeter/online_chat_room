"use client";
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function HomePage() {
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // 清除所有用户数据
  const clearUserData = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('username');
      localStorage.removeItem('currentRoomId'); // 清除当前房间信息
    }
  };

  // 验证token的有效性并获取真实用户信息
  const validateToken = async (token: string): Promise<{ valid: boolean; username?: string }> => {
    try {
      const response = await fetch('/api/user/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const result = await response.json();
        if (result.code === 0 && result.data?.username) {
          return { valid: true, username: result.data.username };
        }
      }
      
      return { valid: false };
    } catch (error) {
      console.error('Token验证失败:', error);
      return { valid: false };
    }
  };

  // 主要逻辑：检查认证状态
  useEffect(() => {
    const checkAuthStatus = async () => {
      if (typeof window === 'undefined') return;

      const token = localStorage.getItem('token');

      // 如果没有token，清除数据并跳转到登录页面
      if (!token) {
        clearUserData();
        setIsLoading(false);
        router.push('/login');
        return;
      }

      // 验证token并获取真实用户信息
      const { valid, username } = await validateToken(token);
      
      if (!valid || !username) {
        // token无效或获取用户信息失败，清除数据并跳转到登录页面
        clearUserData();
        setIsLoading(false);
        router.push('/login');
        return;
      }

      // 验证通过，使用从token验证响应中获取的真实用户名更新本地存储
      localStorage.setItem('username', username);
      
      // 跳转到聊天页面
      router.push('/chat');
    };

    checkAuthStatus();
  }, [router]);

  // 加载中状态
  if (isLoading) {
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
          textAlign: 'center'
        }}>
          <div style={{
            width: 40,
            height: 40,
            border: '4px solid #f3f3f3',
            borderTop: '4px solid #667eea',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 20px'
          }} />
          <h2 style={{ margin: 0, color: '#333' }}>验证用户身份中...</h2>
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

  // 如果没有重定向，显示默认页面（通常不会到达这里）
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
        width: '100%',
        textAlign: 'center'
      }}>
        <h1 style={{ 
          margin: '0 0 8px 0', 
          fontSize: 28, 
          fontWeight: 700, 
          color: '#333',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          EAI匿名聊天室
        </h1>
        <p style={{ margin: '0 0 32px 0', color: '#666', fontSize: 16 }}>
          欢迎来到聊天室
        </p>

        <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
        </div>
      </div>
    </div>
  );
}
