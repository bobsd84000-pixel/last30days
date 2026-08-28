export interface IUser {
  id: string;
  email: string;
  password: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ILoginRequest {
  email: string;
  password: string;
}

export interface IRegisterRequest {
  email: string;
  password: string;
}

export interface IAuthResponse {
  id: string;
  email: string;
  accessToken: string;
  refreshToken: string;
}

export interface IJWTPayload {
  userId: string;
  email: string;
  iat?: number;
  exp?: number;
}

export interface ITodo {
  id: string;
  userId: string;
  title: string;
  completed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreateTodoRequest {
  title: string;
}

export interface IUpdateTodoRequest {
  title?: string;
  completed?: boolean;
}

export interface IErrorResponse {
  error: {
    message: string;
    code: string;
    statusCode: number;
  };
}
