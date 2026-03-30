import React from 'react';
import '../styles/Footer.scss';
import Text from './Text';
const Footer: React.FC = () => {

    const tabs = ['Home', 'Market', 'Settings'];

    return (
        <div className='Footer'>
            {
                tabs.map((el, index) => (
                    <div className='Footer_tab' key={index}>
                        <Text>
                            {el}
                        </Text>
                    </div>
                ))
            }
        </div>
    )
};
export default Footer