import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import useSWR from 'swr';
import type { RoomListRes, RoomPreviewInfo, RoomAddArgs, RoomDeleteArgs } from '../types/api';

interface RoomListProps {
  selectedRoomId: number | null;
  onSelect: (roomId: number) => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

const RoomList: React.FC<RoomListProps> = ({ selectedRoomId, onSelect, isCollapsed = false, onToggleCollapse }) => {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [username, setUsername] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [deletingRoomId, setDeletingRoomId] = useState<number | null>(null);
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

  const { data, error, isLoading, mutate } = useSWR<RoomListRes>('/api/room/list', authenticatedFetcher, { 
    refreshInterval: 1000,  // 每1秒刷新房间列表
    revalidateOnFocus: false,  // 窗口聚焦时不重新验证
    revalidateOnReconnect: true, // 网络重连时重新验证
    onError: (error) => {
      // 检查是否为认证失败错误
      if (error?.message === '认证失败，已跳转到登录页面') {
        return; // 已经处理认证失败，不需要额外操作
      }
    }
  });

  // 获取用户名
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const name = localStorage.getItem('username') || '';
      setUsername(name);
    }
  }, []);

  // 创建房间
  const handleCreateRoom = async () => {
    if (!newRoomName.trim() || !username || isCreating) return;
    
    setIsCreating(true);
    try {
      const token = localStorage.getItem('token');
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('/api/room/add', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          roomName: newRoomName.trim()
        })
      });

      // 检查是否为认证失败
      if (response.status === 401) {
        handleAuthError();
        return;
      }

      const result = await response.json();
      if (result.code === 0) {
        setNewRoomName('');
        setShowCreateForm(false);
        // 刷新房间列表
        mutate();
      } else {
        alert('创建房间失败: ' + (result.message || '未知错误'));
      }
    } catch (error) {
      if (error instanceof Error && error.message === '认证失败，已跳转到登录页面') {
        return; // 认证失败已处理，直接返回
      }
      alert('创建房间失败: 网络错误');
    } finally {
      setIsCreating(false);
    }
  };

  // 删除房间
  const handleDeleteRoom = async (roomId: number, roomName: string) => {
    if (!username || deletingRoomId) return;
    
    if (!confirm(`确定要删除房间 "${roomName}" 吗？此操作不可撤销。`)) {
      return;
    }

    setDeletingRoomId(roomId);
    try {
      const token = localStorage.getItem('token');
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('/api/room/delete', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          roomId: roomId
        })
      });

      // 检查是否为认证失败
      if (response.status === 401) {
        handleAuthError();
        return;
      }

      const result = await response.json();
      if (result.code === 0) {
        // 如果删除的是当前选中的房间，清除选中状态
        if (selectedRoomId === roomId) {
          onSelect(0); // 传递一个无效ID来清除选中状态
        }
        // 刷新房间列表
        mutate();
      } else {
        alert('删除房间失败: ' + (result.message || '未知错误'));
      }
    } catch (error) {
      if (error instanceof Error && error.message === '认证失败，已跳转到登录页面') {
        return; // 认证失败已处理，直接返回
      }
      alert('删除房间失败: 网络错误');
    } finally {
      setDeletingRoomId(null);
    }
  };

  if (isLoading) return <div style={{ width: 260, padding: 16 }}>加载中...</div>;
  if (error) return <div style={{ width: 260, padding: 16 }}>加载房间失败</div>;

  return (
    <div style={{ 
      width: isCollapsed ? 40 : 260, 
      height: '100vh', 
      overflowY: 'auto', 
      borderRight: '1px solid #eee', 
      background: '#fafbfc',
      transition: 'width 0.3s ease',
      position: 'relative'
    }}>
      {/* 收缩按钮 */}
      {onToggleCollapse && (
        <button
          onClick={onToggleCollapse}
          style={{
            position: 'absolute',
            top: 8,
            right: 8,
            width: 24,
            height: 24,
            border: 'none',
            background: '#ff4d4f',
            color: '#fff',
            borderRadius: 4,
            cursor: 'pointer',
            fontSize: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10,
            transition: 'all 0.2s',
            fontWeight: 'bold'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = '#ff7875';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = '#ff4d4f';
          }}
          title={isCollapsed ? '展开侧边栏' : '收缩侧边栏'}
        >
          {isCollapsed ? '>' : '<'}
        </button>
      )}

      {!isCollapsed && (
        <>
          {/* 用户信息区域 */}
          <div style={{ 
            padding: '16px 40px 16px 16px', // 右侧增加padding为收缩按钮留出空间
            borderBottom: '1px solid #f0f0f0', 
            background: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'relative'
          }}>
            <div>
              <div style={{ fontWeight: 500, fontSize: 14, color: '#333' }}>
                当前用户: {username}
              </div>
            </div>
            <button
              onClick={() => {
                if (confirm('确定要退出登录吗？')) {
                  if (typeof window !== 'undefined') {
                    localStorage.removeItem('token');
                    localStorage.removeItem('username');
                    localStorage.removeItem('currentRoomId');
                    window.location.href = '/';
                  }
                }
              }}
              style={{
                padding: '4px 8px',
                border: '1px solid #ddd',
                background: '#fff',
                color: '#666',
                borderRadius: 4,
                cursor: 'pointer',
                fontSize: 12,
                marginRight: 8 // 为收缩按钮留出一些空间
              }}
            >
              退出
            </button>
          </div>

          <div style={{ padding: '16px', borderBottom: '1px solid #f0f0f0' }}>
            <h3 style={{ margin: '0 0 12px 0' }}>
              聊天室列表
            </h3>
            <button
              onClick={() => setShowCreateForm(true)}
              style={{
                width: '100%',
                padding: '8px 12px',
                border: '1px solid #1890ff',
                background: '#fff',
                color: '#1890ff',
                borderRadius: 4,
                cursor: 'pointer',
                fontSize: 14
              }}
            >
              创建房间
            </button>
          </div>

          {showCreateForm && (
            <div style={{ padding: 16, borderBottom: '1px solid #f0f0f0', background: '#fff' }}>
              <div style={{ marginBottom: 8, fontSize: 14, fontWeight: 500 }}>创建新房间</div>
              <input
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  border: '1px solid #ddd',
                  borderRadius: 4,
                  marginBottom: 8,
                  fontSize: 14
                }}
                value={newRoomName}
                onChange={e => setNewRoomName(e.target.value)}
                placeholder="房间名称"
                maxLength={20}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={handleCreateRoom}
                  disabled={isCreating || !newRoomName.trim()}
                  style={{
                    flex: 1,
                    padding: '6px 12px',
                    border: 'none',
                    background: isCreating || !newRoomName.trim() ? '#ccc' : '#1890ff',
                    color: '#fff',
                    borderRadius: 4,
                    cursor: isCreating || !newRoomName.trim() ? 'not-allowed' : 'pointer',
                    fontSize: 14
                  }}
                >
                  {isCreating ? '创建中...' : '确定'}
                </button>
                <button
                  onClick={() => {
                    setShowCreateForm(false);
                    setNewRoomName('');
                  }}
                  style={{
                    flex: 1,
                    padding: '6px 12px',
                    border: '1px solid #ddd',
                    background: '#fff',
                    color: '#666',
                    borderRadius: 4,
                    cursor: 'pointer',
                    fontSize: 14
                  }}
                >
                  取消
                </button>
              </div>
            </div>
          )}

          <div style={{ flex: 1 }}>
            {(data?.rooms ?? []).map((room: RoomPreviewInfo) => (
              <div
                key={room.roomId}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '12px 16px',
                  background: selectedRoomId === room.roomId ? '#e6f7ff' : 'transparent',
                  borderBottom: '1px solid #f0f0f0',
                  position: 'relative'
                }}
              >
                <div
                  onClick={() => onSelect(room.roomId)}
                  style={{
                    flex: 1,
                    cursor: 'pointer',
                    minWidth: 0
                  }}
                >
                  <div style={{ fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span>{room.roomName}</span>
                    <span style={{ fontSize: 10, color: '#999', fontWeight: 'normal' }}>
                      创建者: {room.createdBy}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: '#888', marginTop: 4, wordBreak: 'break-word' }}>
                    {room.lastMessage ? `${room.lastMessage.sender}: ${room.lastMessage.content}` : '暂无消息'}
                  </div>
                </div>
                {/* 只有房间创建者或管理员才能删除房间 */}
                {(room.createdBy === username || username === '管理员') && (
                  <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteRoom(room.roomId, room.roomName);
                  }}
                  disabled={deletingRoomId === room.roomId}
                  style={{
                    width: 28,
                    height: 28,
                    border: 'none',
                    background: deletingRoomId === room.roomId ? '#ccc' : 'transparent',
                    color: deletingRoomId === room.roomId ? '#fff' : '#ff4d4f',
                    borderRadius: 4,
                    cursor: deletingRoomId === room.roomId ? 'not-allowed' : 'pointer',
                    fontSize: 16,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginLeft: 8,
                    flexShrink: 0,
                    opacity: 0.7,
                    transition: 'all 0.2s'
                  }}
                  title="删除房间"
                  onMouseEnter={(e) => {
                    if (deletingRoomId !== room.roomId) {
                      e.currentTarget.style.opacity = '1';
                      e.currentTarget.style.background = '#ff4d4f';
                      e.currentTarget.style.color = '#fff';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (deletingRoomId !== room.roomId) {
                      e.currentTarget.style.opacity = '0.7';
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = '#ff4d4f';
                    }
                  }}
                >
                  {deletingRoomId === room.roomId ? '...' : '×'}
                </button>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {/* 收缩状态下的简化显示 */}
      {isCollapsed && (
        <div style={{ padding: '16px 8px', textAlign: 'center' }}>
          <div style={{ 
            fontSize: 12, 
            color: '#666', 
            transform: 'rotate(90deg)', 
            whiteSpace: 'nowrap',
            marginTop: 20
          }}>
            聊天室
          </div>
        </div>
      )}
    </div>
  );
};

export default RoomList;
