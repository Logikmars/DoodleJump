import React from 'react';
import '../styles/Text.scss';
interface Props {
    children: React.ReactNode;
    fs_36?: boolean;
    fw_800?: boolean;
    fw_700?: boolean;
    fw_600?: boolean;
}
const Text: React.FC<Props> = ({ children, fs_36 = false, fw_800 = false, fw_700 = false, fw_600 = false }) => {

    const className = `Text
        ${fs_36 ? 'Text_fs_36' : ''}
        ${fw_800 ? 'Text_fw_800' : ''}
        ${fw_700 ? 'Text_fw_700' : ''}
        ${fw_600 ? 'Text_fw_600' : ''}
    `

    return (
        <div className={className}>
            {children}
        </div>
    )};
export default Text