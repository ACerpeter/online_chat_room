import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createApiResponse, createApiError, handleApiError } from '@/lib/api-utils'
import { authenticateRequest } from '@/lib/server-auth'
import type { Message } from '@/lib/schemas'

export async function GET(request: NextRequest) {
  try {
    // 验证用户认证
    const authResult = await authenticateRequest(request)
    if (!authResult.success) {
      return authResult.error
    }
    
    const { searchParams } = new URL(request.url)
    const roomIdStr = searchParams.get('roomId')
    const sinceMessageIdStr = searchParams.get('sinceMessageId')
    
    if (!roomIdStr) {
      return createApiError('缺少 roomId 参数', 1, 400)
    }
    
    if (!sinceMessageIdStr) {
      return createApiError('缺少 sinceMessageId 参数', 1, 400)
    }
    
    const roomId = parseInt(roomIdStr)
    const sinceMessageId = parseInt(sinceMessageIdStr)
    
    if (isNaN(roomId) || roomId <= 0) {
      return createApiError('roomId 必须为正数', 1, 400)
    }
    
    if (isNaN(sinceMessageId) || sinceMessageId < 0) {
      return createApiError('sinceMessageId 必须为非负数', 1, 400)
    }
    
    // 检查房间是否存在
    const room = await prisma.room.findUnique({
      where: { roomId }
    })
    
    if (!room) {
      return createApiError('房间不存在', 1, 404)
    }
    
    // 获取指定消息ID之后的新消息
    const messages = await prisma.message.findMany({
      where: {
        roomId,
        messageId: {
          gt: sinceMessageId
        }
      },
      orderBy: { createdAt: 'asc' }
    })
    
    // 转换为 Message 格式
    const messageList: Message[] = messages.map((msg :any)=> ({
      messageId: msg.messageId,
      roomId: msg.roomId,
      sender: msg.sender,
      content: msg.content,
      time: msg.time,
      imageUrl: msg.imageUrl || undefined,
      fileUrl: msg.fileUrl || undefined
    }))
    
    return createApiResponse({ messages: messageList }, '消息更新获取成功')
    
  } catch (error) {
    return handleApiError(error)
  }
}
