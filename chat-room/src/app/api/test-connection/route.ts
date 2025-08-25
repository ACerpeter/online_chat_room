import { NextResponse } from 'next/server';

// GET /api/test-connection - 网络连接测试接口
export async function GET() {
  try {
    const timestamp = new Date().toISOString();
    const serverInfo = {
      status: 'online',
      timestamp,
      server: 'chat-room-server',
      uptime: process.uptime(),
      nodeVersion: process.version,
      platform: process.platform
    };

    return NextResponse.json({
      code: 0,
      message: 'Connection successful',
      data: serverInfo
    }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });
  } catch (error) {
    console.error('Connection test error:', error);
    return NextResponse.json({
      code: 1,
      message: 'Connection failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { 
      status: 500 
    });
  }
}

// HEAD /api/test-connection - 轻量级连接测试
export async function HEAD() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    }
  });
}
