import React from 'react';
// import { Sidebar } from '../components/Sidebar';
// import { Dashboard } from '../components/Dashboard';
// import { ModuleDetail } from '../components/ModuleDetail';
// import { AIChatWindow } from '../components/AIChatWindow';
// import { FunctionModal } from '../components/FunctionModal';
// import { MODULES } from '../constants';
// import { Icon } from '../components/Icons';
import { SubFunction, AIAction } from '../types';
import { storageService } from '../services/storage';

export default function Test() {
    console.log("Test page loaded", SubFunction, AIAction, storageService);
    return (
        <>
            <Head title="Test Page" />
            <div className="flex">
            Test page

            </div>
        </>
    );
}
