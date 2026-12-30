import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { ParagraphNode, TextNode } from 'lexical';
import ExampleTheme from '../components/post/editor/ExampleTheme.js';
import { ImageNode } from '../components/post/editor/ImageNode.jsx';
import PostCommentForm from '../components/post/comment/PostCommentForm.jsx';
import PostCommentList from '../components/post/comment/PostCommentList.jsx';
import { getPost, getAttachmentDownloadUrl, deletePost } from '../api/postApi';
import { useToast } from '../components/common/Toast';
import { formatFileSize } from '../utils/js/fileUtil';
import { getPostComments, addPostComment, deletePostComment } from '../api/postCommentApi';
import './PostDetail.css';
import '../components/post/editor/Editor.css';

const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
};

function ContentLoader({ content }) {
    const [editor] = useLexicalComposerContext();
    useEffect(() => {
        if (!content) return;
        try {
            const state = editor.parseEditorState(content);
            editor.setEditorState(state);
        } catch (e) {
            console.error('Failed to parse content:', e);
        }
    }, [editor, content]);
    return null;
}

const editorConfig = {
    editable: false,
    namespace: 'PostViewer',
    nodes: [ParagraphNode, TextNode, ImageNode],
    onError(error) { throw error; },
    theme: ExampleTheme,
};

export default function PostDetail({ isAdmin }) {
    const { id } = useParams();
    const [post, setPost] = useState(null);
    const [comments, setComments] = useState([]);
    const [isDeleting, setIsDeleting] = useState(false);
    const navigate = useNavigate();
    const { showToast } = useToast();

    const handlePostDelete = async () => {
        if (!window.confirm('Delete this post? Attachments and images will be permanently removed.')) return;
        setIsDeleting(true);
        try {
            await deletePost(id);
            showToast('Post deleted.');
            navigate('/post');
        } catch (e) {
            console.error(e);
            const status = e.response?.status;
            showToast(status === 401 || status === 403 ? 'Admin login required.' : 'Failed to delete post.');
            setIsDeleting(false);
        }
    };

    useEffect(() => {
        getPost(id).then(setPost).catch(console.error);
        getPostComments(id).then(setComments).catch(console.error);
    }, [id]);

    const handleCommentSubmit = async (data) => {
        try {
            await addPostComment(id, data);
            setComments(await getPostComments(id));
        } catch (e) {
            console.error(e);
            alert('Failed to submit comment.');
        }
    };

    const handleCommentDelete = async (commentId, password, isAdminComment) => {
        if (!window.confirm('This action cannot be undone. Do you want to proceed?')) return;
        try {
            await deletePostComment(id, { id: commentId, password, isAdmin: isAdminComment });
            setComments(await getPostComments(id));
        } catch (e) {
            if (e.response?.status === 403) {
                alert('Incorrect password.');
            } else {
                alert('Failed to delete comment.');
            }
        }
    };

    if (!post) return null;

    return (
        <main className="contents-container crimson-text-regular">
            <div className="post-detail">
                <h1 className="post-detail-title">{post.title}</h1>
                <div className="post-detail-meta">
                    <span className="post-detail-date">{formatDate(post.createdAt)}</span>
                    {isAdmin && (
                        <button className="post-detail-delete-btn" onClick={handlePostDelete} disabled={isDeleting}>
                            {isDeleting ? 'Deleting...' : 'Delete'}
                        </button>
                    )}
                </div>
                <div className="post-detail-divider" />
                <LexicalComposer initialConfig={editorConfig} key={post.id}>
                    <ContentLoader content={post.content} />
                    <RichTextPlugin
                        contentEditable={<ContentEditable className="post-detail-content" />}
                        ErrorBoundary={LexicalErrorBoundary}
                    />
                </LexicalComposer>

                {post.files && post.files.length > 0 && (
                    <div className="post-detail-attachments">
                        <span className="post-detail-attachments-label">Attachments</span>
                        {post.files.map(file => (
                            <a key={file.id} className="post-detail-attachment-item"
                                href={getAttachmentDownloadUrl(file.id)}>
                                <span className="post-detail-attachment-name">{file.originalName}</span>
                                {file.fileSize != null && (
                                    <span className="post-detail-attachment-size">{formatFileSize(file.fileSize)}</span>
                                )}
                            </a>
                        ))}
                    </div>
                )}

                <div className="post-detail-comment-section">
                    <PostCommentForm onSubmit={handleCommentSubmit} isAdmin={isAdmin} />
                    <PostCommentList comments={comments} onDelete={handleCommentDelete} isAdmin={isAdmin} />
                </div>
            </div>
        </main>
    );
}
