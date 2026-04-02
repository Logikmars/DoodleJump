import React from 'react';
import '../styles/Header.scss';
import Text from './Text';
import gameStore from '../stores/gameStore';
import tgUserStore from '../stores/tgUserStore';
import { observer } from 'mobx-react-lite';

const Header: React.FC = () => {
    return (
        <div className='Header'>
            <Text fs_36 fw_700>
                {tgUserStore.displayName}
            </Text>
            <div className='Header_money'>
                {/* <img src="/money.svg" alt="money" />
                <Text fw_600>
                    1000
                </Text> */}
                <Text fw_600>
                {gameStore.score}
                </Text>
            </div>
        </div>
    )};
export default observer(Header);