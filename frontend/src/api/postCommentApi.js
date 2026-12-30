import axios from "axios";
import { API_SERVER_HOST } from './apiClient';

const prefix = (postId) => `${API_SERVER_HOST}/api/post/${postId}/comment`;

export const getPostComments = async (postId) => {
    const response = await axios.get(`${prefix(postId)}/list`, { withCredentials: true });
    return response.data;
};

export const addPostComment = async (postId, data) => {
    const response = await axios.post(`${prefix(postId)}/input`, data, { withCredentials: true });
    return response.data;
};

export const deletePostComment = async (postId, data) => {
    await axios.post(`${prefix(postId)}/delete`, data, { withCredentials: true });
};
