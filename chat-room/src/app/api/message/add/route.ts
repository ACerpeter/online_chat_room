import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createApiResponse, createApiError, handleApiError } from '@/lib/api-utils'
import { authenticateRequest } from '@/lib/server-auth'

export async function POST(request: NextRequest) {
  try {
    // 验证用户认证
    const authResult = await authenticateRequest(request);
    if (!authResult.success) {
      return authResult.error;
    }
    
    const { username } = authResult.user!
    const body = await request.json()
    const { roomId, content, imageUrl, fileUrl } = body
    
    // 验证必需参数
    if (!roomId || typeof roomId !== 'number') {
      return createApiError('请提供有效的房间ID', 1, 400)
    }
    
    if (!content || typeof content !== 'string' || !content.trim()) {
      return createApiError('消息内容不能为空', 1, 400)
    }
    
    // 检查房间是否存在
    const room = await prisma.room.findUnique({
      where: { roomId }
    })
    
    if (!room) {
      return createApiError('房间不存在', 1, 404)
    }
    
    // 创建消息，使用从 token 中获取的用户名
    const message = await prisma.message.create({
      data: {
        roomId,
        sender: username, // 使用认证后的用户名
        content: content.trim(),
        imageUrl, // 包含图片URL（可选）
        fileUrl, // 包含文件URL（可选）
        time: Math.floor(Date.now() / 1000) // 当前时间戳（秒）
      }
    })
    
    // 更新房间的 updatedAt 时间
    await prisma.room.update({
      where: { roomId },
      data: { updatedAt: new Date() }
    })
    
    return createApiResponse(null, '消息发送成功')
    
  } catch (error) {
    return handleApiError(error)
  }
}
