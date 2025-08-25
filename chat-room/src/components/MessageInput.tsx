import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface MessageInputProps {
  onSend: (content: string, imageUrl?: string, fileUrl?: string) => void;
}

const MessageInput: React.FC<MessageInputProps> = ({ onSend }) => {
  const [value, setValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showUploadMenu, setShowUploadMenu] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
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

  const handleSend = async () => {
    if (value.trim() && !isSending) {
      setIsSending(true);
      try {
        await onSend(value.trim());
        setValue('');
        // 重置输入框高度为单行
        if (inputRef.current) {
          inputRef.current.style.height = 'auto';
          inputRef.current.style.height = '40px';
        }
        inputRef.current?.focus();
      } catch (error) {
        console.error('发送消息失败:', error);
      } finally {
        setIsSending(false);
      }
    }
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setShowUploadMenu(false);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const token = localStorage.getItem('token');
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('/api/upload', {
        method: 'POST',
        headers,
        body: formData,
      });

      // 检查是否为认证失败
      if (response.status === 401) {
        handleAuthError();
        return;
      }

      const result = await response.json();
      
      if (result.code === 0) {
        // 发送包含图片的消息
        await onSend('image', result.data.imageUrl);
      } else {
        alert(result.message || '图片上传失败');
      }
    } catch (error) {
      console.error('图片上传失败:', error);
      // 检查是否为认证失败相关错误
      if (error instanceof Error && error.message.includes('401')) {
        handleAuthError();
        return;
      }
      alert('图片上传失败');
    } finally {
      setIsUploading(false);
      // 清空文件输入
      if (imageInputRef.current) {
        imageInputRef.current.value = '';
      }
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setShowUploadMenu(false);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const token = localStorage.getItem('token');
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('/api/upload-file', {
        method: 'POST',
        headers,
        body: formData,
      });

      // 检查是否为认证失败
      if (response.status === 401) {
        handleAuthError();
        return;
      }

      const result = await response.json();
      
      if (result.code === 0) {
        // 发送包含文件的消息
        await onSend('file', undefined, result.data.fileUrl);
      } else {
        alert(result.message || '文件上传失败');
      }
    } catch (error) {
      console.error('文件上传失败:', error);
      // 检查是否为认证失败相关错误
      if (error instanceof Error && error.message.includes('401')) {
        handleAuthError();
        return;
      }
      alert('文件上传失败');
    } finally {
      setIsUploading(false);
      // 清空文件输入
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleUploadClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isUploading || isSending) return;
    setShowUploadMenu(!showUploadMenu);
  };

  const handleImageUploadClick = () => {
    imageInputRef.current?.click();
  };

  const handleFileUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
    // Shift+Enter 允许换行，不做任何处理
  };

  // 点击外部区域关闭菜单
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showUploadMenu) {
        setShowUploadMenu(false);
      }
    };

    if (showUploadMenu) {
      document.addEventListener('click', handleClickOutside);
    }

    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [showUploadMenu]);

  return (
    <div style={{ padding: 16, borderTop: '1px solid #eee', background: '#fff', display: 'flex', alignItems: 'flex-end', position: 'relative' }}>
      {/* 隐藏的文件输入 */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        style={{ display: 'none' }}
      />
      <input
        ref={fileInputRef}
        type="file"
        onChange={handleFileUpload}
        style={{ display: 'none' }}
      />
      
      {/* 上传菜单 */}
      {showUploadMenu && !isUploading && (
        <div style={{
          position: 'absolute',
          bottom: 70,
          left: 16,
          background: '#fff',
          border: '1px solid #ddd',
          borderRadius: 6,
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          zIndex: 1000
        }}>
          <button
            onClick={handleImageUploadClick}
            style={{
              display: 'block',
              width: '100%',
              padding: '10px 16px',
              border: 'none',
              background: 'transparent',
              textAlign: 'left',
              cursor: 'pointer',
              fontSize: 14,
              borderBottom: '1px solid #eee'
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = '#f5f5f5'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
          >
            📷 上传图片
          </button>
          <button
            onClick={handleFileUploadClick}
            style={{
              display: 'block',
              width: '100%',
              padding: '10px 16px',
              border: 'none',
              background: 'transparent',
              textAlign: 'left',
              cursor: 'pointer',
              fontSize: 14
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = '#f5f5f5'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
          >
            📁 上传文件
          </button>
        </div>
      )}
      
      {/* 上传按钮 */}
      <button
        onClick={handleUploadClick}
        disabled={isUploading || isSending}
        style={{
          marginRight: 12,
          width: 40,
          height: 40,
          borderRadius: 6,
          border: '1px solid #ddd',
          background: isUploading ? '#f0f0f0' : '#fff',
          cursor: isUploading || isSending ? 'not-allowed' : 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 18,
          color: isUploading ? '#ccc' : '#666',
          transition: 'all 0.2s'
        }}
        onMouseEnter={(e) => {
          if (!isUploading && !isSending) {
            e.currentTarget.style.borderColor = '#1890ff';
            e.currentTarget.style.color = '#1890ff';
          }
        }}
        onMouseLeave={(e) => {
          if (!isUploading && !isSending) {
            e.currentTarget.style.borderColor = '#ddd';
            e.currentTarget.style.color = '#666';
          }
        }}
      >
        {isUploading ? '⌛' : '+'}
      </button>
      
      <textarea
        ref={inputRef}
        style={{ 
          flex: 1, 
          padding: '10px 12px', 
          borderRadius: 6, 
          border: '1px solid #ddd', 
          fontSize: 14,
          outline: 'none',
          transition: 'border-color 0.2s',
          resize: 'none',
          minHeight: 40,
          maxHeight: 120,
          lineHeight: 1.5,
          wordWrap: 'break-word',
          overflowWrap: 'break-word',
          fontFamily: 'inherit'
        }}
        value={value}
        onChange={e => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="输入消息... (按 Enter 发送，Shift+Enter 换行)"
        maxLength={500}
        disabled={isSending || isUploading}
        onFocus={e => e.target.style.borderColor = '#1890ff'}
        onBlur={e => e.target.style.borderColor = '#ddd'}
        rows={1}
        onInput={(e) => {
          const target = e.target as HTMLTextAreaElement;
          target.style.height = 'auto';
          target.style.height = Math.min(target.scrollHeight, 120) + 'px';
        }}
      />
      <button
        style={{ 
          marginLeft: 12, 
          padding: '10px 20px', 
          borderRadius: 6, 
          border: 'none', 
          background: isSending || isUploading || !value.trim() ? '#ccc' : '#1890ff', 
          color: '#fff', 
          fontWeight: 500, 
          fontSize: 14, 
          cursor: isSending || isUploading || !value.trim() ? 'not-allowed' : 'pointer',
          transition: 'background-color 0.2s'
        }}
        onClick={handleSend}
        disabled={isSending || isUploading || !value.trim()}
      >
        {isSending ? '发送中...' : '发送'}
      </button>
    </div>
  );
};

export default MessageInput;
