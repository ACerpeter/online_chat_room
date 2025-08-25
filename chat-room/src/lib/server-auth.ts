import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, JwtPayload } from '@/lib/auth-utils';
import { prisma } from '@/lib/prisma';
import { createApiError } from '@/lib/api-utils';

/**
 * 服务器端认证结果接口
 */
export interface AuthResult {
  success: boolean;
  user?: {
    userId: number;
    username: string;
  };
  error?: NextResponse;
}

/**
 * 验证请求中的 token 是否有效
 * @param request NextJS 请求对象
 * @returns 认证结果，包含用户信息或错误响应
 */
export async function authenticateRequest(request: NextRequest): Promise<AuthResult> {
  try {
    // 获取 Authorization header
    const authHeader = request.headers.get('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return {
        success: false,
        error: createApiError('请提供有效的认证token', 1, 401)
      };
    }

    // 提取 token
    const token = authHeader.substring(7); // 移除 "Bearer " 前缀
    
    // 验证 JWT token
    const decoded = verifyToken(token);
    
    if (!decoded) {
      return {
        success: false,
        error: createApiError('token无效或已过期', 1, 401)
      };
    }

    // 检查用户是否仍然存在于数据库中
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId }
    });

    if (!user) {
      return {
        success: false,
        error: createApiError('用户不存在', 1, 401)
      };
    }

    // 检查用户名是否一致
    if (user.username !== decoded.username) {
      return {
        success: false,
        error: createApiError('用户信息不一致', 1, 401)
      };
    }

    // 认证成功，返回用户信息
    return {
      success: true,
      user: {
        userId: user.id,
        username: user.username
      }
    };

  } catch (error) {
    console.error('Token验证失败:', error);
    return {
      success: false,
      error: createApiError('服务器内部错误', 1, 500)
    };
  }
}
