import { z } from 'zod'

// API 响应结构
export const ApiResponseSchema = z.object({
  message: z.string(),
  code: z.number(),
  data: z.any().nullable()
})

// 消息模型
export const MessageSchema = z.object({
  messageId: z.number(),
  roomId: z.number(),
  sender: z.string(),
  content: z.string(),
  time: z.number(),
  imageUrl: z.string().optional(), // 可选的图片URL
  fileUrl: z.string().optional() // 可选的文件URL
})

// 房间预览信息
export const RoomPreviewInfoSchema = z.object({
  roomId: z.number(),
  roomName: z.string(),
  createdBy: z.string(), // 房间创建者
  lastMessage: MessageSchema.nullable()
})

// 创建房间参数
export const RoomAddArgsSchema = z.object({
  user: z.string().min(1, '用户名不能为空'),
  roomName: z.string().min(1, '房间名不能为空').max(50, '房间名不能超过50个字符')
})

// 创建房间响应
export const RoomAddResSchema = z.object({
  roomId: z.number()
})

// 房间列表响应
export const RoomListResSchema = z.object({
  rooms: z.array(RoomPreviewInfoSchema)
})

// 删除房间参数
export const RoomDeleteArgsSchema = z.object({
  user: z.string().min(1, '用户名不能为空'),
  roomId: z.number().positive('房间ID必须为正数')
})

// 添加消息参数
export const MessageAddArgsSchema = z.object({
  roomId: z.number().positive('房间ID必须为正数'),
  content: z.string().min(1, '消息内容不能为空').max(1000, '消息内容不能超过1000个字符'),
  sender: z.string().min(1, '发送者不能为空'),
  imageUrl: z.string().optional(), // 可选的图片URL
  fileUrl: z.string().optional() // 可选的文件URL
})

// 房间消息列表参数
export const RoomMessageListArgsSchema = z.object({
  roomId: z.number().positive('房间ID必须为正数')
})

// 房间消息列表响应
export const RoomMessageListResSchema = z.object({
  messages: z.array(MessageSchema)
})

// 更新消息列表参数
export const RoomMessageGetUpdateArgsSchema = z.object({
  roomId: z.number().positive('房间ID必须为正数'),
  sinceMessageId: z.number().nonnegative('消息ID必须为非负数')
})

// 更新消息列表响应
export const RoomMessageGetUpdateResSchema = z.object({
  messages: z.array(MessageSchema)
})

// 类型导出
export type ApiResponse<T = any> = z.infer<typeof ApiResponseSchema> & { data: T }
export type Message = z.infer<typeof MessageSchema>
export type RoomPreviewInfo = z.infer<typeof RoomPreviewInfoSchema>
export type RoomAddArgs = z.infer<typeof RoomAddArgsSchema>
export type RoomAddRes = z.infer<typeof RoomAddResSchema>
export type RoomListRes = z.infer<typeof RoomListResSchema>
export type RoomDeleteArgs = z.infer<typeof RoomDeleteArgsSchema>
export type MessageAddArgs = z.infer<typeof MessageAddArgsSchema>
export type RoomMessageListArgs = z.infer<typeof RoomMessageListArgsSchema>
export type RoomMessageListRes = z.infer<typeof RoomMessageListResSchema>
export type RoomMessageGetUpdateArgs = z.infer<typeof RoomMessageGetUpdateArgsSchema>
export type RoomMessageGetUpdateRes = z.infer<typeof RoomMessageGetUpdateResSchema>
