import React from 'react';

interface SceneCharacterAvatarProps {
    name: string;
    className?: string;
}

const SceneCharacterName: React.FC<SceneCharacterAvatarProps> = ({
    name,
    className = '',
}) => {

    return (
        <div className={` ${className}`}>
            <div className="bg-gradient-to-r from-sky-500 to-violet-400  p-1 skew-2">
                <div className='-skew-2 bg-white py-3 px-7'>
                    {name ? (
                        <span className="font-timonela-title text-white text-3xl  md:text-5xl font-bold [text-shadow:_4px_5px_0px_rgb(0_0_0_/_1.00)] "
                            style={{
                                WebkitTextStroke: `1px #000`,
                            }}>{name}</span>
                    ) : (
                        <span className="text-sm font-medium md:text-5xl text-gray-500">Sin Nombre</span>
                    )
                    }
                </div>
            </div>
        </div>
    );
};

export default SceneCharacterName;
