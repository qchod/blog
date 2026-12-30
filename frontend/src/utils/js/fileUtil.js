// 첨부 가능한 압축 파일 확장자 (백엔드 PostService.ARCHIVE_EXTENSIONS 와 동일하게 유지)
export const ARCHIVE_EXTENSIONS = [
    '.zip', '.7z', '.rar', '.tar', '.gz', '.tgz', '.bz2', '.tbz2', '.xz', '.txz', '.alz', '.egg',
];

export const ARCHIVE_ACCEPT = ARCHIVE_EXTENSIONS.join(',');

export const isArchiveFile = (name) => {
    const lower = (name ?? '').toLowerCase();
    return ARCHIVE_EXTENSIONS.some(ext => lower.endsWith(ext));
};

export const formatFileSize = (bytes) => {
    if (bytes == null) return '';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let size = bytes;
    let i = 0;
    while (size >= 1024 && i < units.length - 1) {
        size /= 1024;
        i++;
    }
    return `${i === 0 ? size : size.toFixed(1)} ${units[i]}`;
};
