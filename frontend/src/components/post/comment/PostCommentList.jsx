import PostCommentItem from './PostCommentItem.jsx';
import '../../board/CommentList.css';

const PostCommentList = ({ comments, onDelete, isAdmin }) => {
    return (
        <section className="board-output">
            {comments.map(comment => (
                <PostCommentItem
                    key={comment.id}
                    item={comment}
                    onDelete={onDelete}
                    isAdmin={isAdmin}
                />
            ))}
        </section>
    );
};

export default PostCommentList;
