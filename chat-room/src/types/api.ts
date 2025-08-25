export interface Message {
  messageId: number;
  roomId: number;
  sender: string;
  content: string;
  imageUrl?: string; // 可选的图片URL字段
  fileUrl?: string; // 可选的文件URL字段
  time: number;
}

export interface RoomPreviewInfo {
  roomId: number;
  roomName: string;
  createdBy: string; // 房间创建者
  lastMessage: Message | null;
}

export interface RoomAddArgs {
  user: string;
  roomName: string;
}
export interface RoomAddRes {
  roomId: number;
}
export interface RoomListRes {
  rooms: RoomPreviewInfo[];
}
export interface RoomDeleteArgs {
  user: string;
  roomId: number;
}
export interface MessageAddArgs {
  roomId: number;
  content: string;
  sender: string;
  imageUrl?: string; // 可选的图片URL字段
  fileUrl?: string; // 可选的文件URL字段
}
export interface RoomMessageListArgs {
  roomId: number;
}
export interface RoomMessageListRes {
  messages: Message[];
}
export interface RoomMessageGetUpdateArgs {
  roomId: number;
  sinceMessageId: number;
}
export interface RoomMessageGetUpdateRes {
  messages: Message[];
}

// 统一返回模式
export interface ApiResponse<T = any> {
  message: string;
  code: number;
  data: T | null;
}

// 用户注册
export interface UserRegisArgs {
  user: string;
  passWord: string;
}

export interface UserRegisRes {
  status: number;
}

// 用户登录
export interface UserLoginArgs {
  user: string;
  passWord: string;
}

export interface UserLoginRes {
  status: number;
  token: string;
}
