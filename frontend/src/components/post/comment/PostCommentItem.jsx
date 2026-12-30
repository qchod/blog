import { useState } from 'react';
import { dateUtil } from '../../../utils/js/dateUtil.js';
import '../../board/CommentItem.css';

const PostCommentItem = ({ item, onDelete, isAdmin }) => {
    const [showDeleteInput, setShowDeleteInput] = useState(false);
    const [inputPassword, setInputPassword] = useState('');

    const handleDelete = () => {
        onDelete(item.id, inputPassword, item.isAdmin);
        setInputPassword('');
        setShowDeleteInput(false);
    };

    const cancelDelete = () => {
        setInputPassword('');
        setShowDeleteInput(false);
    };

    if (item.isAdmin) {
        return (
            <div className="board-item-row admin-board-item">
                <div className="board-item-admin">
                    <div className="admin-header">
                        <span>Admin</span>
                        <span className="admin-icon"><i className="bi bi-check" /></span>
                        {isAdmin && (
                            <span className="delete-icon" style={{ marginLeft: 'auto' }}
                                onClick={() => onDelete(item.id, '', true)}>
                                <i className="bi bi-x" />
                            </span>
                        )}
                    </div>
                    <div className="content-row"><span className="content">{item.content}</span></div>
                    <div className="date-row"><span className="createdAt">{dateUtil(new Date(item.createdAt))}</span></div>
                </div>
            </div>
        );
    }

    return (
        <div className="board-item-row user-board-item">
            <div className="board-item-user">
                <div className="commentHeadRow">
                    <div className="nickname-box"><span className="nickname">{item.nickname}</span></div>
                    <div className="deleteContainer" style={{ paddingLeft: showDeleteInput ? '12px' : '' }}>
                        {showDeleteInput ? (
                            <div className="password-input-box" style={{ display: 'flex' }}>
                                <input type="password" className="password-input" value={inputPassword}
                                    onChange={e => setInputPassword(e.target.value)} />
                                <button className="delete-btn" onClick={handleDelete}><i className="bi bi-check" /></button>
                                <button className="cancel-btn" onClick={cancelDelete}><i className="bi bi-x" /></button>
                            </div>
                        ) : (
                            <span className="delete-icon" onClick={() => setShowDeleteInput(true)}>
                                <i className="bi bi-x" />
                            </span>
                        )}
                    </div>
                </div>
                <div className="content-row"><span className="content">{item.content}</span></div>
                <div className="date-row"><span className="createdAt">{dateUtil(new Date(item.createdAt))}</span></div>
            </div>
        </div>
    );
};

export default PostCommentItem;
