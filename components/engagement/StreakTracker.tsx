import React from 'react';
import { useState, useEffect } from 'react';
import { FlameIcon } from '../icons/Icons';
import { useUser } from '../../contexts/UserContext';

const StreakTracker: React.FC = () => {
    const { user } = useUser();
    const streak = user.currentStreak || 0;

    const isHotStreak = streak >= 5;

    return (
        <div 
            className="glass-card relative overflow-hidden p-6 text-center flex flex-col items-center justify-center transition-all duration-500"
            style={isHotStreak ? { 
                background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.15) 0%, rgba(168, 85, 247, 0.15) 100%)',
                borderColor: 'rgba(236, 72, 153, 0.3)'
            } : {}}
        >
             <div 
                className="p-3 rounded-full mb-3"
                style={{ background: isHotStreak ? 'rgba(236, 72, 153, 0.2)' : 'rgba(168, 85, 247, 0.15)' }}
             >
                <FlameIcon 
                    className="w-8 h-8" 
                    style={{ color: isHotStreak ? '#ec4899' : '#a855f7' }}
                />
             </div>
             <h3 className="text-3xl font-bold" style={{ color: '#4a3f6b' }}>{streak}</h3>
             <p className="text-sm" style={{ color: '#9f8bc1' }}>Day Streak</p>
             {isHotStreak && (
                <div className="mt-2 text-xs font-bold animate-pulse-soft" style={{ color: '#ec4899' }}>
                    ON FIRE!
                </div>
             )}
        </div>
    );
};

export default StreakTracker;
