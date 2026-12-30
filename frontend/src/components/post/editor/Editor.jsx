/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */

import { AutoFocusPlugin } from '@lexical/react/LexicalAutoFocusPlugin';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import {
    $isTextNode,
    isHTMLElement,
    ParagraphNode,
    TextNode,
} from 'lexical';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../common/Toast';

import ExampleTheme from './ExampleTheme.js';
import { ImageNode } from './ImageNode.jsx';
import ImagePlugin from './plugins/ImagePlugin';
import ToolbarPlugin from './plugins/ToolbarPlugin';
import { parseAllowedColor, parseAllowedFontSize } from './styleConfig';
import { savePost, uploadAttachment, deleteAttachment } from '../../../api/postApi';
import { ARCHIVE_ACCEPT, isArchiveFile, formatFileSize } from '../../../utils/js/fileUtil';

import "./Editor.css"

const removeStylesExportDOM = (editor, target) => {
    const output = target.exportDOM(editor);
    if (output && isHTMLElement(output.element)) {
        for (const el of [
            output.element,
            ...output.element.querySelectorAll('[style],[class]'),
        ]) {
            el.removeAttribute('class');
            el.removeAttribute('style');
        }
    }
    return output;
};

const exportMap = new Map([
    [ParagraphNode, removeStylesExportDOM],
    [TextNode, removeStylesExportDOM],
]);

const getExtraStyles = (element) => {
    let extraStyles = '';
    const fontSize = parseAllowedFontSize(element.style.fontSize);
    const backgroundColor = parseAllowedColor(element.style.backgroundColor);
    const color = parseAllowedColor(element.style.color);

    if (fontSize && fontSize !== '15px') {
        extraStyles += `font-size: ${fontSize};`;
    }
    if (backgroundColor && backgroundColor !== 'rgb(255, 255, 255)') {
        extraStyles += `background-color: ${backgroundColor};`;
    }
    if (color && color !== 'rgb(0, 0, 0)') {
        extraStyles += `color: ${color};`;
    }

    return extraStyles;
};

const constructImportMap = () => {
    const importMap = {};

    for (const [tag, fn] of Object.entries(TextNode.importDOM() || {})) {
        importMap[tag] = (importNode) => {
            const importer = fn(importNode);
            if (!importer) return null;

            return {
                ...importer,
                conversion: (element) => {
                    const output = importer.conversion(element);
                    if (
                        output === null ||
                        output.forChild === undefined ||
                        output.after !== undefined ||
                        output.node !== null
                    ) {
                        return output;
                    }
                    const extraStyles = getExtraStyles(element);
                    if (extraStyles) {
                        const { forChild } = output;
                        return {
                            ...output,
                            forChild: (child, parent) => {
                                const textNode = forChild(child, parent);
                                if ($isTextNode(textNode)) {
                                    textNode.setStyle(textNode.getStyle() + extraStyles);
                                }
                                return textNode;
                            },
                        };
                    }
                    return output;
                },
            };
        };
    }

    return importMap;
};

const editorConfig = {
    html: {
        export: exportMap,
        import: constructImportMap(),
    },
    namespace: 'React.js Demo',
    nodes: [ParagraphNode, TextNode, ImageNode],
    onError(error) {
        throw error;
    },
    theme: ExampleTheme,
};

export default function Editor() {
    const [title, setTitle] = useState('');
    // 첨부파일: { key, name, size, progress, status: 'uploading' | 'done' | 'error', id, controller }
    const [attachments, setAttachments] = useState([]);
    const [isDragging, setIsDragging] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const editorStateRef = useRef(null);
    const dropInputRef = useRef(null);
    const dragDepthRef = useRef(0);
    const { showToast } = useToast();
    const navigate = useNavigate();

    // 드롭 영역 밖에 파일을 떨어뜨렸을 때 브라우저가 파일을 열어버리지 않도록 막음
    useEffect(() => {
        const preventFileDrop = (e) => {
            if (e.dataTransfer?.types?.includes('Files')) e.preventDefault();
        };
        window.addEventListener('dragover', preventFileDrop);
        window.addEventListener('drop', preventFileDrop);
        return () => {
            window.removeEventListener('dragover', preventFileDrop);
            window.removeEventListener('drop', preventFileDrop);
        };
    }, []);

    const updateAttachment = (key, patch) => {
        setAttachments(prev => prev.map(a => (a.key === key ? { ...a, ...patch } : a)));
    };

    const startUpload = async (file) => {
        const key = crypto.randomUUID();
        const controller = new AbortController();
        setAttachments(prev => [...prev, {
            key, name: file.name, size: file.size, progress: 0, status: 'uploading', id: null, controller,
        }]);
        try {
            const saved = await uploadAttachment(file, {
                signal: controller.signal,
                onProgress: (progress) => updateAttachment(key, { progress }),
            });
            updateAttachment(key, { status: 'done', progress: 100, id: saved.id, controller: null });
        } catch (e) {
            if (controller.signal.aborted) return; // 사용자가 취소한 경우 (이미 목록에서 제거됨)
            console.error(e);
            updateAttachment(key, { status: 'error', controller: null });
            const status = e.response?.status;
            showToast(status === 401 || status === 403
                ? 'Admin login required.'
                : `Failed to upload ${file.name}.`);
        }
    };

    const addFiles = (fileList) => {
        const files = Array.from(fileList ?? []);
        const rejected = files.filter(f => !isArchiveFile(f.name));
        if (rejected.length > 0) {
            showToast(`Only archive files are allowed: ${rejected.map(f => f.name).join(', ')}`);
        }
        files.filter(f => isArchiveFile(f.name)).forEach(startUpload);
    };

    const handleAttachmentAdd = (e) => {
        addFiles(e.target.files);
        e.target.value = '';
    };

    const handleAttachmentRemove = (item) => {
        if (item.status === 'uploading') item.controller?.abort();
        if (item.status === 'done' && item.id != null) {
            deleteAttachment(item.id).catch(console.error);
        }
        setAttachments(prev => prev.filter(a => a.key !== item.key));
    };

    const handleDragEnter = (e) => {
        if (!e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
        dragDepthRef.current += 1;
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        if (!e.dataTransfer.types.includes('Files')) return;
        dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
        if (dragDepthRef.current === 0) setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        dragDepthRef.current = 0;
        setIsDragging(false);
        addFiles(e.dataTransfer.files);
    };

    const isUploading = attachments.some(a => a.status === 'uploading');

    const handleSave = async () => {
        if (!title.trim()) {
            showToast('Title is required.');
            return;
        }
        if (isUploading) {
            showToast('Please wait until all uploads finish.');
            return;
        }
        const content = JSON.stringify(editorStateRef.current?.toJSON() ?? {});
        const attachmentIds = attachments.filter(a => a.status === 'done').map(a => a.id);
        setIsSaving(true);
        try {
            await savePost({ title, content, attachmentIds });
            showToast('Post published.');
            navigate('/post');
        } catch (e) {
            console.error(e);
            const status = e.response?.status;
            showToast(status === 401 || status === 403
                ? 'Admin login required.'
                : 'Failed to publish post.');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="post-wrapper">
            <LexicalComposer initialConfig={editorConfig}>
                <div className="editor-toolbar-box">
                    <ToolbarPlugin onAttachmentAdd={handleAttachmentAdd} />
                </div>
                <div className="editor-content-box">
                    <input
                        className="post-title-input"
                        type="text"
                        value={title}
                        onChange={e => setTitle(e.target.value)}
                    />
                    <div className="title-divider" />
                    <div className="editor-inner">
                        <RichTextPlugin
                            contentEditable={
                                <ContentEditable
                                    className="editor-input"
                                />
                            }
                            ErrorBoundary={LexicalErrorBoundary}
                        />
                        <HistoryPlugin />
                        <AutoFocusPlugin />
                        <ImagePlugin />
                        <OnChangePlugin onChange={(state) => { editorStateRef.current = state; }} />
                    </div>
                </div>
            </LexicalComposer>

            <div className="post-attachments">
                {attachments.length > 0 && (
                    <div className="attachment-list">
                        {attachments.map(item => (
                            <div key={item.key} className={`attachment-item ${item.status}`}>
                                <div className="attachment-info">
                                    <span className="attachment-name">{item.name}</span>
                                    <span className="attachment-meta">
                                        {formatFileSize(item.size)}
                                        {item.status === 'uploading' && ` · ${item.progress}%`}
                                        {item.status === 'error' && ' · Upload failed'}
                                    </span>
                                </div>
                                {item.status === 'uploading' && (
                                    <div className="attachment-progress">
                                        <div className="attachment-progress-bar" style={{ width: `${item.progress}%` }} />
                                    </div>
                                )}
                                <button
                                    className="attachment-remove"
                                    onClick={() => handleAttachmentRemove(item)}
                                    aria-label={item.status === 'uploading' ? '업로드 취소' : '첨부파일 삭제'}>
                                    ×
                                </button>
                            </div>
                        ))}
                    </div>
                )}
                <div
                    className={`attachment-dropzone ${isDragging ? 'dragging' : ''}`}
                    onDragEnter={handleDragEnter}
                    onDragOver={e => e.preventDefault()}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => dropInputRef.current.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') dropInputRef.current.click(); }}>
                    Drag &amp; drop archive files here, or click to select
                    <span className="attachment-dropzone-hint">{ARCHIVE_ACCEPT.replaceAll(',', ' ')}</span>
                </div>
                <input
                    type="file"
                    multiple
                    accept={ARCHIVE_ACCEPT}
                    ref={dropInputRef}
                    style={{ display: 'none' }}
                    onChange={handleAttachmentAdd}
                />
            </div>

            <div className="post-actions">
                <button
                    className="save-btn"
                    onClick={handleSave}
                    disabled={isSaving || isUploading}>
                    {isSaving ? 'Publishing...' : isUploading ? 'Uploading...' : 'Publish'}
                </button>
            </div>
        </div>
    );
}
