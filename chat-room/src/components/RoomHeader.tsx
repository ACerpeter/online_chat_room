import React, { useState, useEffect, useCallback } from 'react';
import { testConnection, getConnectionInterval } from '../utils/connection-test';

interface RoomHeaderProps {
  roomName: string;
  showNetworkStatus?: boolean; //控制是否显示网络状态
}

const RoomHeader: React.FC<RoomHeaderProps> = ({ roomName, showNetworkStatus = false }) => {
  const [isOnline, setIsOnline] = useState(true);
  const [isChecking, setIsChecking] = useState(false);

  // 通过本地API检测网络连接状态
  const checkOnlineStatus = useCallback(async () => {
    if (!showNetworkStatus) return false;
    
    // 简单直接的并发检查
    if (isChecking) {
      console.log('检测已在进行中，跳过');
      return false;
    }
    
    console.log('开始网络检测，设置 isChecking = true');
    setIsChecking(true);
    
    try {
      // 先检查浏览器网络状态
      if (!navigator.onLine) {
        console.log('浏览器显示离线状态');
        setIsOnline(false);
        setIsChecking(false);
        return false;
      }
      
      console.log('开始本地服务器连接测试...');
      // 使用本地API测试连接
      const result = await testConnection();
      
      if (result.success) {
        console.log(`连接测试成功，延迟: ${result.latency}ms`);
        setIsOnline(true);
        return true;
      } else {
        console.log(`连接测试失败: ${result.error}`);
        setIsOnline(false);
        return false;
      }
    } catch (error) {
      console.log('网络检测异常:', error);
      setIsOnline(false);
      return false;
    } finally {
      console.log('检测完成，设置 isChecking = false');
      setIsChecking(false);//finally里面别写返回，执行到前面的return之后，会先执行finally里面的内容，再return前面的内容
    }
  }, [showNetworkStatus]); 

  // 监听网络状态变化和定期检测
  useEffect(() => {
    if (!showNetworkStatus) return;
    
    // 监听浏览器网络状态变化事件
    const handleOnline = () => {
      console.log('浏览器检测到网络连接');
      checkOnlineStatus(); 
    };
    
    const handleOffline = () => {
      console.log('浏览器检测到网络断开');
      setIsOnline(false); 
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    // 立即执行初始检测
    console.log('组件挂载，开始初始网络检测');
    const initialCheckTimer = setTimeout(() => {
      checkOnlineStatus(); 
    }, 100);

    // 定期检测网络状态（从环境变量获取间隔时间）
    const intervalMs = getConnectionInterval();
    const intervalId = setInterval(() => {
      console.log(`定期检测触发 (间隔: ${intervalMs}ms)`);
      checkOnlineStatus(); 
    }, intervalMs);

    return () => {
      console.log('清理网络检测相关资源');
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearTimeout(initialCheckTimer);
      clearInterval(intervalId);
    };
  }, [showNetworkStatus]); 

  return (
    <div style={{ 
      padding: '16px 24px', 
      borderBottom: '1px solid #eee', 
      background: '#fff', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'space-between' 
    }}>
      <div>
        <div style={{ fontWeight: 600, fontSize: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
          {roomName}
          {/* 只有在 showNetworkStatus 为 true 时才显示网络状态指示器 */}
          {showNetworkStatus && (
            <div 
              className={isOnline && !isChecking ? 'pulse' : ''}
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: isChecking ? '#faad14' : (isOnline ? '#52c41a' : '#ff4d4f'),
                animation: isChecking ? 'pulse 1s infinite' : undefined
              }} 
              title={
                isChecking ? '检测网络状态中...' : 
                (isOnline ? '在线 - 已连接到互联网' : '离线 - 无法连接到互联网')
              } 
            />
          )}
        </div>
        <div style={{ fontSize: 12, color: '#666', marginTop: 2 }}>
          {showNetworkStatus ? (
            isChecking ? '检测网络状态中...' : 
            (isOnline ? '在线聊天室 · 实时更新中' : '离线模式 · 无法连接网络')
          ) : (
            '在线聊天室'
          )}
        </div>
      </div>
    </div>
  );
};

export default RoomHeader;
