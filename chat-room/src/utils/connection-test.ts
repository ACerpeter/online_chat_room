/**
 * 网络连接测试工具
 */

// 获取本地连接测试URL
export function getConnectionTestUrl(): string {
  // 从环境变量获取配置
  const localIP = process.env.NEXT_PUBLIC_LOCAL_IP || 'localhost';
  const localPort = process.env.NEXT_PUBLIC_LOCAL_PORT || '3000';
  
  // 在浏览器环境中，优先使用当前域名
  if (typeof window !== 'undefined') {
    const currentOrigin = window.location.origin;
    return `${currentOrigin}/api/test-connection`;
  }
  
  // 服务器环境中使用配置的地址
  return `http://${localIP}:${localPort}/api/test-connection`;
}

// 获取连接测试超时时间
export function getConnectionTimeout(): number {
  const timeout = process.env.NEXT_PUBLIC_CONNECTION_TEST_TIMEOUT;
  return timeout ? parseInt(timeout, 10) : 3000;
}

// 获取连接测试间隔时间
export function getConnectionInterval(): number {
  const interval = process.env.NEXT_PUBLIC_CONNECTION_TEST_INTERVAL;
  return interval ? parseInt(interval, 10) : 30000;
}

// 测试网络连接
export async function testConnection(): Promise<{
  success: boolean;
  latency: number;
  error?: string;
  data?: any;
}> {
  const startTime = Date.now();
  const testUrl = getConnectionTestUrl();
  const timeout = getConnectionTimeout();
  
  try {
    console.log(`开始连接测试: ${testUrl}`);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    
    const response = await fetch(testUrl, {
      method: 'GET',
      signal: controller.signal,
      cache: 'no-cache',
      headers: {
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }
    });
    
    clearTimeout(timeoutId);
    const latency = Date.now() - startTime;
    
    if (response.ok) {
      const data = await response.json();
      console.log(`连接测试成功: ${latency}ms`);
      return {
        success: true,
        latency,
        data
      };
    } else {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
  } catch (error) {
    const latency = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.log(`连接测试失败: ${errorMessage} (${latency}ms)`);
    
    return {
      success: false,
      latency,
      error: errorMessage
    };
  }
}
