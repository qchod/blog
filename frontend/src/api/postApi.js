import axios from "axios";
import { API_SERVER_HOST } from './apiClient';

const prefix = `${API_SERVER_HOST}/api/post`;

export const uploadImage = async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await axios.post(`${prefix}/upload/image`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        withCredentials: true,
    });
    return { url: `${API_SERVER_HOST}${response.data.url}` };
};

export const getPost = async (id) => {
    const response = await axios.get(`${prefix}/${id}`, { withCredentials: true });
    return response.data;
};

export const getPostList = async (lastId = 0, size = 10) => {
    const response = await axios.get(`${prefix}/list`, {
        params: { lastId, size },
        withCredentials: true,
    });
    return response.data;
};

// 첨부파일(압축 파일)을 즉시 업로드. 반환값: { id, originalName, fileSize, ... }
export const uploadAttachment = async (file, { onProgress, signal } = {}) => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await axios.post(`${prefix}/upload/attachment`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        withCredentials: true,
        signal,
        onUploadProgress: (e) => {
            if (onProgress && e.total) onProgress(Math.round((e.loaded / e.total) * 100));
        },
    });
    return response.data;
};

// 아직 게시글에 연결되지 않은 첨부파일 삭제
export const deleteAttachment = async (fileId) => {
    await axios.delete(`${prefix}/file/${fileId}`, { withCredentials: true });
};

// 게시글 삭제 (관리자 전용)
export const deletePost = async (id) => {
    await axios.delete(`${prefix}/${id}`, { withCredentials: true });
};

export const getAttachmentDownloadUrl =(fileId) => `${prefix}/file/${fileId}/download`;

export const savePost = async ({ title, content, attachmentIds }) => {
    const formData = new FormData();
    formData.append("title", title);
    formData.append("content", content);
    (attachmentIds ?? []).forEach(id => formData.append("attachmentIds", id));
    const response = await axios.post(`${prefix}/save`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        withCredentials: true,
    });
    return response.data;
};
