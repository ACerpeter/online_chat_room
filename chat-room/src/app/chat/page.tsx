"use client";
import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import useSWR from 'swr';
import RoomList from '../../components/RoomList';
import MessageList from '../../components/MessageList';
import MessageInput from '../../components/MessageInput';
import RoomHeader from '../../components/RoomHeader';
import type { RoomPreviewInfo, RoomListRes, RoomMessageListRes, Message } from '../../types/api';

const API_PREFIX = process.env.NODE_ENV === 'development' ? '' : '';

export default function ChatRoomPage() {
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [selfName, setSelfName] = useState('');
  const [roomName, setRoomName] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const lastMessageId = useRef<number>(0);
  const isRefreshing = useRef<boolean>(false);
  const hasAutoRestored = useRef<boolean>(false); // 标记是否已经执行过自动恢复
  const router = useRouter();

  // 处理认证失败的通用函数
  const handleAuthError = () => {
    // 清除本地存储的认证信息
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('username');
      localStorage.removeItem('currentRoomId');
    }
    // 跳转到登录页面
    router.push('/login');
  };

  // 带认证的 fetcher 函数
  const authenticatedFetcher = async (url: string) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await fetch(url, { headers });
    
    // 检查是否为认证失败
    if (response.status === 401) {
      handleAuthError();
      throw new Error('认证失败，已跳转到登录页面');
    }
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    if (data.code !== 0) {
      throw new Error(data.message || 'API调用失败');
    }
    return data.data;
  };

  // 验证用户身份并获取真实用户信息
  const validateAuth = async () => {
    try {
      if (typeof window === 'undefined') return { valid: false };

      const token = localStorage.getItem('token');

      // 检查token是否存在
      if (!token) {
        return { valid: false };
      }

      // 验证token有效性并获取真实用户信息
      const response = await fetch('/api/user/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        return { valid: false };
      }

      const result = await response.json();
      
      // 检查响应是否成功并包含用户信息
      if (result.code === 0 && result.data?.username) {
        // 使用从token验证响应中获取的真实用户名
        const realUsername = result.data.username;
        localStorage.setItem('username', realUsername);
        setSelfName(realUsername);
        return { valid: true };
      }

      return { valid: false };
    } catch (error) {
      console.error('身份验证失败:', error);
      return { valid: false };
    }
  };

  // 清除用户数据并跳转
  const clearDataAndRedirect = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('username');
      localStorage.removeItem('currentRoomId'); // 清除当前房间信息
      router.push('/login');
    }
  };

  // 页面加载时验证身份
  useEffect(() => {
    const checkAuth = async () => {
      setIsLoading(true);
      const { valid } = await validateAuth();
      
      if (valid) {
        setIsAuthenticated(true);
      } else {
        clearDataAndRedirect();
        return;
      }
      
      setIsLoading(false);
    };

    checkAuth();
  }, [router]);

  // 刷新消息的通用函数
  const refreshMessages = async (roomId: number) => {
    if (isRefreshing.current) {
      return; // 如果正在刷新，直接返回
    }
    
    isRefreshing.current = true;
    try {
      const currentLastId = lastMessageId.current;
      const token = localStorage.getItem('token');
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${API_PREFIX}/api/room/message/getUpdate?roomId=${roomId}&sinceMessageId=${currentLastId}`, {
        headers
      });
      
      // 检查是否为认证失败
      if (response.status === 401) {
        handleAuthError();
        return;
      }
      
      const res = await response.json();
      
      if (res.code === 0 && res.data.messages.length > 0) {
        // 关键修复：检查请求的房间是否仍然是当前选中的房间
        if (selectedRoomId !== roomId) {
          console.log(`忽略房间${roomId}的消息更新，当前房间是${selectedRoomId}`);
          return; // 房间已切换，忽略这次更新
        }
        
        // 过滤掉已存在的消息，避免重复
        setMessages(prev => {
          const existingIds = new Set(prev.map(msg => msg.messageId));
          const newMessages = res.data.messages.filter((msg: Message) => !existingIds.has(msg.messageId));
          if (newMessages.length > 0) {
            // 确保 lastMessageId 始终是最新的最大值
            const maxNewId = Math.max(...newMessages.map((msg: Message) => msg.messageId));
            lastMessageId.current = Math.max(lastMessageId.current, maxNewId);
            return [...prev, ...newMessages];
          }
          return prev;
        });
      }
    } catch (error) {
      console.error('获取新消息失败:', error);
      // 检查是否为认证失败错误
      if (error instanceof Error && error.message === '认证失败，已跳转到登录页面') {
        return; // 认证失败已处理，直接返回
      }
    } finally {
      isRefreshing.current = false;
    }
  };

  // 处理房间选择
  const handleRoomSelect = (roomId: number) => {
    if (roomId === 0) {
      // 清除选中状态（用于删除房间时）
      setSelectedRoomId(null);
      setRoomName('');
      setMessages([]);
      lastMessageId.current = 0;
      isRefreshing.current = false; // 只有清除当前房间时才重置刷新状态
      // 清除localStorage中的房间信息
      if (typeof window !== 'undefined') {
        localStorage.removeItem('currentRoomId');
      }
    } else {
      setSelectedRoomId(roomId);
      isRefreshing.current = false; // 重置刷新状态
      // 保存当前房间ID到localStorage
      if (typeof window !== 'undefined') {
        localStorage.setItem('currentRoomId', roomId.toString());
      }
    }
  };


  // 获取房间列表（只有认证通过后才获取）
  const { data: roomListData } = useSWR<RoomListRes>(
    isAuthenticated ? `${API_PREFIX}/api/room/list` : null, 
    authenticatedFetcher, 
    { 
      refreshInterval: 1000,  // 每1秒刷新房间列表
      revalidateOnFocus: false,  // 窗口聚焦时不重新验证
      revalidateOnReconnect: true,  // 网络重连时重新验证
      onError: (error) => {
        // 检查是否为认证失败错误
        if (error?.message === '认证失败，已跳转到登录页面') {
          return; // 已经处理认证失败，不需要额外操作
        }
      }
    }
  );

  // 检测当前房间是否被删除
  useEffect(() => {
    if (!roomListData || !selectedRoomId) return;

    // 检查当前选中的房间是否还存在
    const currentRoomExists = roomListData.rooms.some(room => room.roomId === selectedRoomId);
    
    if (!currentRoomExists) {
      // 当前房间被删除了，提示用户并清除状态
      alert('您当前所在的房间已被删除，将返回房间选择页面');
      
      // 清除所有相关状态
      setSelectedRoomId(null);
      setRoomName('');
      setMessages([]);
      lastMessageId.current = 0;
      isRefreshing.current = false;
      
      // 清除localStorage中的房间信息
      if (typeof window !== 'undefined') {
        localStorage.removeItem('currentRoomId');
      }
    }
  }, [roomListData, selectedRoomId]);

  // 自动恢复上次选中的房间
  useEffect(() => {
    if (!isAuthenticated || !roomListData || selectedRoomId !== null || hasAutoRestored.current) return;

    // 检查是否有保存的房间ID
    const savedRoomId = localStorage.getItem('currentRoomId');
    if (savedRoomId) {
      const roomId = parseInt(savedRoomId);
      
      // 检查房间是否还存在
      const roomExists = roomListData.rooms.some(room => room.roomId === roomId);
      
      if (roomExists) {
        // 房间存在，自动进入
        console.log(`自动恢复房间: ${roomId}`);
        setSelectedRoomId(roomId);
        isRefreshing.current = false;
        // 确保localStorage中的数据是最新的
        localStorage.setItem('currentRoomId', roomId.toString());
      } else {
        // 房间不存在，清除localStorage
        console.log(`房间 ${roomId} 不存在，清除保存的房间信息`);
        localStorage.removeItem('currentRoomId');
      }
    }
    
    // 标记已经执行过自动恢复
    hasAutoRestored.current = true;
  }, [isAuthenticated, roomListData]); // 保持依赖数组不变

  // 选中房间后获取房间名
  useEffect(() => {
    if (selectedRoomId && roomListData) {
      const room = roomListData.rooms.find(r => r.roomId === selectedRoomId);
      setRoomName(room?.roomName || '');
    }
  }, [selectedRoomId, roomListData]);

  // 选中房间后获取历史消息（只有认证通过后才执行）
  useEffect(() => {
    if (!isAuthenticated || !selectedRoomId) {
      setMessages([]);
      lastMessageId.current = 0;
      isRefreshing.current = false;
      return;
    }
    
    // 重置刷新状态
    isRefreshing.current = false;
    
    const token = localStorage.getItem('token');
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    fetch(`${API_PREFIX}/api/room/message/list?roomId=${selectedRoomId}`, {
      headers
    })
      .then(res => {
        // 检查是否为认证失败
        if (res.status === 401) {
          handleAuthError();
          return Promise.reject(new Error('认证失败'));
        }
        return res.json();
      })
      .then(res => {
        if (res.code === 0) {
          // 确保消息唯一性
          const uniqueMessages = res.data.messages.filter((msg: Message, index: number, arr: Message[]) => 
            arr.findIndex(m => m.messageId === msg.messageId) === index
          );
          setMessages(uniqueMessages);
          lastMessageId.current = uniqueMessages.length > 0 ? uniqueMessages[uniqueMessages.length - 1].messageId : 0;
        }
      })
      .catch((error) => {
        // 检查是否为认证失败错误
        if (error?.message === '认证失败') {
          return; // 认证失败已处理，直接返回
        }
        setMessages([]);
        lastMessageId.current = 0;
      });
  }, [isAuthenticated, selectedRoomId]);

  // 定时拉取新消息（只有认证通过后才执行）
  useEffect(() => {
    if (!isAuthenticated || !selectedRoomId) return;
    
    const timer = setInterval(() => {
      refreshMessages(selectedRoomId);
    }, 1000);  // 每1秒拉取新消息
    
    return () => clearInterval(timer);
  }, [isAuthenticated, selectedRoomId]);

  // 发送消息
  const handleSend = async (content: string, imageUrl?: string, fileUrl?: string) => {
    if (!selectedRoomId || !selfName) return;
    
    try {
      const token = localStorage.getItem('token');
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${API_PREFIX}/api/message/add`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ 
          roomId: selectedRoomId, 
          content, 
          sender: selfName,
          imageUrl,
          fileUrl
        })
      });

      // 检查是否为认证失败
      if (response.status === 401) {
        handleAuthError();
        return;
      }

      const result = await response.json();
      if (result.code === 0) {
        // 发送成功后立即拉取新消息
        refreshMessages(selectedRoomId);
      } else {
        throw new Error(result.message || '发送失败');
      }
    } catch (error) {
      console.error('发送消息失败:', error);
      // 检查是否为认证失败错误
      if (error instanceof Error && error.message === '认证失败') {
        return; // 认证失败已处理，直接返回
      }
      alert('发送消息失败，请重试');
    }
  };

  // 页面布局
  // 如果正在加载认证状态，显示加载界面
  if (isLoading) {
    return (
      <div style={{ 
        display: 'flex', 
        height: '100vh', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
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

  // 如果未通过认证，不渲染聊天界面（会被重定向）
  if (!isAuthenticated) {
    return null;
  }

  // 正常的聊天界面
  return (
    <div style={{ display: 'flex', height: '100vh', background: '#f7f8fa' }}>
      <RoomList
        selectedRoomId={selectedRoomId}
        onSelect={handleRoomSelect}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {selectedRoomId ? (
          <>
            <RoomHeader roomName={roomName} showNetworkStatus={true} />
            <MessageList messages={messages} selfName={selfName} />
            <MessageInput onSend={handleSend} />
          </>
        ) : (
          <div style={{ 
            flex: 1, 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            flexDirection: 'column',
            color: '#666',
            fontSize: 16
          }}>
            <div style={{ marginBottom: 8 }}>欢迎, {selfName}!</div>
            <div>请选择一个聊天室或创建新的聊天室开始聊天</div>
          </div>
        )}
      </div>
    </div>
  );
}
