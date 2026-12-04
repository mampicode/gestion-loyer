import axiosInstance from "../api/axiosInstance";

export const sendChatMessage = async ({ message, userId, role, history }) => {
  const response = await axiosInstance.post("/chat", {
    message,
    userId,
    role,
    history,
  });
  return response.data;
};
