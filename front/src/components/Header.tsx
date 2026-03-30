import React from 'react';
import '../styles/Header.scss';
import Text from './Text';
const Header: React.FC = () => {
    return (
        <div className='Header'>
            <Text fs_36 fw_700>
                Name
            </Text>
            <div className='Header_money'>
                <img src="/money.svg" alt="money" />
                <Text fw_600>
                    1000
                </Text>
            </div>
        </div>
    )};
export default Header