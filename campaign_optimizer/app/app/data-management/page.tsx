
// Data Management Page
// Enhanced with restored upload wizard and data management operations

'use client';

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Upload, Database } from 'lucide-react';
import OriginalDataManagementDashboard from '@/components/original-data-management-dashboard';
import RestoredUploadWizard from '@/components/restored-upload-wizard';

export default function DataManagementPage() {
  const [activeTab, setActiveTab] = useState('upload');

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="space-y-8">
          {/* Header */}
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Data Management Center
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Upload new campaign data or manage existing datasets
            </p>
          </div>

          {/* Main Content */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-2 bg-muted border border-border">
              <TabsTrigger 
                value="upload" 
                className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
                onClick={() => setActiveTab('upload')}
              >
                <Upload className="h-4 w-4 mr-2" />
                Upload New Data
              </TabsTrigger>
              <TabsTrigger 
                value="manage" 
                className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
                onClick={() => setActiveTab('manage')}
              >
                <Database className="h-4 w-4 mr-2" />
                Manage Existing Data
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upload" className="space-y-6">
              <div className="bg-card rounded-lg p-6 border border-border">
                <RestoredUploadWizard />
              </div>
            </TabsContent>

            <TabsContent value="manage" className="space-y-6">
              <OriginalDataManagementDashboard />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

