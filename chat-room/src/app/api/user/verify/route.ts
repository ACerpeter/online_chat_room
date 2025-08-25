import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth-utils';
import { ApiResponse } from '@/types/api';

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({
        message: '缺少或无效的认证头',
        code: 1,
        data: null
      } as ApiResponse, { status: 401 });
    }

    const token = authHeader.substring(7); // 移除 "Bearer " 前缀
    
    // 验证JWT token
    const decoded = verifyToken(token);
    
    if (!decoded) {
      return NextResponse.json({
        message: 'Token无效或已过期',
        code: 1,
        data: null
      } as ApiResponse, { status: 401 });
    }

    // 检查用户是否仍然存在于数据库中
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId }
    });

    if (!user) {
      return NextResponse.json({
        message: '用户不存在',
        code: 1,
        data: null
      } as ApiResponse, { status: 401 });
    }

    // 检查用户名是否一致
    if (user.username !== decoded.username) {
      return NextResponse.json({
        message: '用户信息不一致',
        code: 1,
        data: null
      } as ApiResponse, { status: 401 });
    }

    return NextResponse.json({
      message: 'Token验证成功',
      code: 0,
      data: {
        userId: user.id,
        username: user.username
      }
    } as ApiResponse, { status: 200 });

  } catch (error) {
    console.error('Token验证失败:', error);
    return NextResponse.json({
      message: 'Token验证失败',
      code: 1,
      data: null
    } as ApiResponse, { status: 500 });
  }
}
