import React, { useEffect, useRef, useState } from 'react';
import type { Message } from '../types/api';

interface MessageListProps {
  messages: Message[];
  selfName: string;
}

const MessageList: React.FC<MessageListProps> = ({ messages, selfName }) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [lastMessageCount, setLastMessageCount] = useState(0);
  const [imageBlobs, setImageBlobs] = useState<Map<string, string>>(new Map());

  // 获取身份验证请求头
  const getAuthHeaders = (): HeadersInit => {
    const token = localStorage.getItem('token');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  };

  // 加载带身份验证的图片
  const loadImageWithAuth = async (imageUrl: string): Promise<string | null> => {
    try {
      const response = await fetch(imageUrl, {
        headers: getAuthHeaders()
      });

      if (!response.ok) {
        console.error('Failed to load image:', response.statusText);
        return null;
      }

      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      
      return blobUrl;
    } catch (error) {
      console.error('Error loading image:', error);
      return null;
    }
  };

  // 下载带身份验证的文件
  const downloadFileWithAuth = async (fileUrl: string, filename: string) => {
    try {
      const response = await fetch(fileUrl, {
        headers: getAuthHeaders()
      });

      if (!response.ok) {
        console.error('Failed to download file:', response.statusText);
        return;
      }

      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      
      // 创建下载链接
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // 清理blob URL
      URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error('Error downloading file:', error);
    }
  };

  // 加载所有图片
  useEffect(() => {
    const loadImages = async () => {
      for (const message of messages) {
        if (message.imageUrl && !imageBlobs.has(message.imageUrl)) {
          const blobUrl = await loadImageWithAuth(message.imageUrl);
          if (blobUrl) {
            setImageBlobs(prev => new Map(prev).set(message.imageUrl!, blobUrl));
          }
        }
      }
    };

    loadImages();
  }, [messages]);

  // 清理函数 - 清理不再使用的blob URLs
  useEffect(() => {
    return () => {
      imageBlobs.forEach(blobUrl => {
        URL.revokeObjectURL(blobUrl);
      });
    };
  }, []);

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 跟踪新消息数量用于动画
  useEffect(() => {
    setLastMessageCount(messages.length);
  }, [messages]);

  // 从服务器文件名中提取原始文件名
  const extractOriginalFileName = (fileUrl: string): string => {
    // 格式: timestamp_randomString_originalFileName
    const serverFileName = fileUrl.split('/').pop() || '文件';
    const parts = serverFileName.split('_');
    return parts.length >= 3 ? parts.slice(2).join('_') : serverFileName;
  };

  // 根据用户名生成头像颜色
  const getAvatarColor = (name: string) => {
    const colors = ['#ff7875', '#ff9c6e', '#ffc069', '#fff566', '#95de64', '#5cdbd3', '#69c0ff', '#85a5ff', '#b37feb', '#f759ab'];
    const index = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % colors.length;
    return colors[index];
  };

  // 格式化时间
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp * 1000);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    
    if (isToday) {
      return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    } else {
      return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' }) + ' ' + 
             date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    }
  };

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 16, background: '#f7f8fa' }}>
      {messages.length === 0 && (
        <div style={{ color: '#aaa', textAlign: 'center', marginTop: 40 }}>
          暂无消息，开始聊天吧~
        </div>
      )}
      {messages.map((msg, index) => {
        const isSelf = selfName === msg.sender;
        return (
          <div key={`${msg.messageId}-${index}`} style={{
            display: 'flex',
            flexDirection: isSelf ? 'row-reverse' : 'row',
            alignItems: 'flex-start',
            marginBottom: 16
          }}>
            <div style={{
              width: 36, 
              height: 36, 
              borderRadius: '50%', 
              background: getAvatarColor(msg.sender),
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              fontWeight: 700, 
              fontSize: 14,
              color: '#fff',
              margin: '0 8px',
              flexShrink: 0
            }}>
              {msg.sender.slice(0, 2)}
            </div>
            <div style={{ maxWidth: '60%', minWidth: 0 }}>
              <div style={{ 
                fontSize: 12, 
                color: '#888', 
                marginBottom: 4,
                textAlign: isSelf ? 'right' : 'left'
              }}>
                {msg.sender} · {formatTime(msg.time)}
              </div>
              <div style={{
                background: isSelf ? '#1890ff' : '#fff',
                color: isSelf ? '#fff' : '#333',
                border: isSelf ? 'none' : '1px solid #e6e6e6',
                borderRadius: 8,
                padding: (msg.imageUrl || msg.fileUrl) ? '4px' : '8px 12px',
                wordBreak: 'break-word',
                boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
                position: 'relative'
              }}>
                {msg.imageUrl ? (
                  <img 
                    src={imageBlobs.get(msg.imageUrl) || '/dummy.jpeg'} 
                    alt="聊天图片"
                    style={{
                      maxWidth: 200,
                      maxHeight: 200,
                      borderRadius: 4,
                      display: 'block',
                      cursor: 'pointer',
                      opacity: imageBlobs.get(msg.imageUrl) ? 1 : 0.5
                    }}
                    onClick={() => {
                      const blobUrl = imageBlobs.get(msg.imageUrl!);
                      if (blobUrl) {
                        // 点击图片放大查看
                        const newWindow = window.open();
                        if (newWindow) {
                          newWindow.document.write(`
                            <html>
                              <head><title>查看图片</title></head>
                              <body style="margin:0;padding:20px;background:#000;display:flex;align-items:center;justify-content:center;">
                                <img src="${blobUrl}" style="max-width:100%;max-height:100%;object-fit:contain;" />
                              </body>
                            </html>
                          `);
                        }
                      }
                    }}
                  />
                ) : msg.fileUrl ? (
                  <div style={{
                    background: '#fff',
                    border: '1px solid #ddd',
                    borderRadius: 6,
                    padding: '12px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    minWidth: 200,
                    maxWidth: 300,
                    cursor: 'pointer'
                  }}
                  onClick={() => {
                    // 下载文件
                    const originalFileName = extractOriginalFileName(msg.fileUrl!);
                    downloadFileWithAuth(msg.fileUrl!, originalFileName);
                  }}
                  >
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      flex: 1,
                      color: '#333'
                    }}>
                      <span style={{ marginRight: 8, fontSize: 16 }}>📄</span>
                      <span style={{ fontSize: 14, fontWeight: 500 }}>
                        {extractOriginalFileName(msg.fileUrl)}
                      </span>
                    </div>
                    <div style={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      background: '#ff4d4f',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fff',
                      fontSize: 12,
                      flexShrink: 0
                    }}>
                      ↓
                    </div>
                  </div>
                ) : (
                  msg.content
                )}
              </div>
            </div>
          </div>
        );
      })}
      <div ref={messagesEndRef} />
    </div>
  );
};

export default MessageList;
