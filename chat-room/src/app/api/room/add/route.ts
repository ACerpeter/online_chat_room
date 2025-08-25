import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createApiResponse, createApiError, handleApiError } from '@/lib/api-utils'
import { verifyToken } from '@/lib/auth-utils'

export async function POST(request: NextRequest) {
  try {
    // 验证 token
    const authHeader = request.headers.get('Authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return createApiError('请提供有效的认证token', 1, 401)
    }
    
    const token = authHeader.substring(7)
    const payload = verifyToken(token)
    if (!payload) {
      return createApiError('token无效或已过期', 1, 401)
    }
    
    const body = await request.json()
    const { roomName } = body
    
    if (!roomName || typeof roomName !== 'string' || !roomName.trim()) {
      return createApiError('房间名不能为空', 1, 400)
    }
    
    // 检查房间名是否已存在
    const existingRoom = await prisma.room.findFirst({
      where: { roomName: roomName.trim() }
    })
    
    if (existingRoom) {
      return createApiError('房间名已存在', 1, 400)
    }
    
    // 创建房间，使用从 token 中获取的用户名
    const room = await prisma.room.create({
      data: {
        roomName: roomName.trim(),
        createdBy: payload.username  // 使用从 token 中获取的用户名
      }
    })
    
    return createApiResponse({ roomId: room.roomId }, '房间创建成功')
    
  } catch (error) {
    return handleApiError(error)
  }
}
