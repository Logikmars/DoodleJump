import React from 'react';
import '../styles/GamePoints.scss';
import Text from './Text';
import { observer } from 'mobx-react-lite';
import gameStore from '../stores/gameStore';

const GamePoints: React.FC = () => {
    return (
        <div className='GamePoints'>
            <Text fs_36 fw_800>
                {gameStore.score}
            </Text>
        </div>
    )
};
export default observer(GamePoints);