
'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Upload,
  FileText, 
  CheckCircle, 
  AlertTriangle,
  Database,
  Settings,
  BarChart3,
  MapPin,
  Clock,
  Users,
  Target,
  Zap,
  Info,
  AlertCircle,
  Search,
  RotateCcw,
  Eye,
  ArrowRight,
  Lightbulb,
  Star,
  TrendingUp,
  Shuffle,
  X,
  Trash2,
  Calendar,
  DollarSign,
  Activity,
  FileIcon,
  Building2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface PartnerData {
  id: string;
  name: string;
  vertical: string;
  transactionType: string;
  volume: number;
  revenue: number;
  earliestDate: string | null;
  latestDate: string | null;
  cpa: number;
  fileCount: number;
  uploadsCount: number;
  recordsCount: number;
}

interface UploadData {
  id: string;
  filename: string;
  originalName: string;
  partnerName: string;
  vertical: string | null;
  transactionType: string | null;
  targetCpa: number | null;
  totalRows: number | null;
  validRows: number | null;
  campaignDataCount: number;
  analysesCount: number;
  uploadedAt: string;
  processedAt: string | null;
  status: string;
}

export default function OriginalDataManagementDashboard() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('overview');
  const [partners, setPartners] = useState<PartnerData[]>([]);
  const [uploads, setUploads] = useState<UploadData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [partnerName, setPartnerName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  // Load data on component mount
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      // Load partners data
      const partnersResponse = await fetch('/api/data/partners');
      if (partnersResponse.ok) {
        const partnersData = await partnersResponse.json();
        setPartners(partnersData.partners || []);
      }

      // Load uploads data
      const uploadsResponse = await fetch('/api/data/uploads');
      if (uploadsResponse.ok) {
        const uploadsData = await uploadsResponse.json();
        setUploads(uploadsData.uploads || []);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
      toast({
        title: "Error",
        description: "Failed to load data management information",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async () => {
    if (!selectedFile || !partnerName.trim()) {
      toast({
        title: "Missing Information",
        description: "Please select a file and provide a partner name",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('partnerId', partnerName);

      const response = await fetch('/api/upload/csv', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const result = await response.json();
        toast({
          title: "Upload Successful",
          description: `File uploaded successfully with ${result.upload.totalRows} rows`,
        });
        setSelectedFile(null);
        setPartnerName('');
        await loadData(); // Refresh data
      } else {
        const error = await response.json();
        throw new Error(error.error || 'Upload failed');
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload Failed",
        description: error instanceof Error ? error.message : "An error occurred during upload",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteRecentFile = async () => {
    if (uploads.length === 0) return;

    const mostRecentUpload = uploads[0]; // Uploads are ordered by uploadedAt desc
    
    try {
      const response = await fetch(`/api/data/delete?type=recent&uploadId=${mostRecentUpload.id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast({
          title: "File Deleted",
          description: `Successfully deleted ${mostRecentUpload.originalName}`,
        });
        await loadData(); // Refresh data
      } else {
        const error = await response.json();
        throw new Error(error.error || 'Delete failed');
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast({
        title: "Delete Failed",
        description: error instanceof Error ? error.message : "An error occurred during deletion",
        variant: "destructive",
      });
    }
  };

  const handleDeletePartnerData = async (partnerId: string, partnerName: string) => {
    try {
      const response = await fetch(`/api/data/delete?type=partner&partnerId=${partnerId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast({
          title: "Partner Data Deleted",
          description: `Successfully deleted all data for ${partnerName}`,
        });
        await loadData(); // Refresh data
      } else {
        const error = await response.json();
        throw new Error(error.error || 'Delete failed');
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast({
        title: "Delete Failed",
        description: error instanceof Error ? error.message : "An error occurred during deletion",
        variant: "destructive",
      });
    }
  };

  const handleDeleteAllData = async () => {
    try {
      const response = await fetch(`/api/data/delete?type=all`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast({
          title: "All Data Deleted",
          description: "Successfully deleted all data from the system",
        });
        await loadData(); // Refresh data
      } else {
        const error = await response.json();
        throw new Error(error.error || 'Delete failed');
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast({
        title: "Delete Failed",
        description: error instanceof Error ? error.message : "An error occurred during deletion",
        variant: "destructive",
      });
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };

  const filteredPartners = partners.filter(partner =>
    partner.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    partner.vertical.toLowerCase().includes(searchTerm.toLowerCase()) ||
    partner.transactionType.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0 && files[0].type === 'text/csv') {
      setSelectedFile(files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8"
        >
          {/* Header */}
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              Data Management Center
            </h1>
            <p className="text-lg text-slate-300 max-w-2xl mx-auto">
              Comprehensive data management for Campaign Optimization Analysis
            </p>
          </div>

          {/* Main Content */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-4 bg-slate-800/50 border border-slate-700">
              <TabsTrigger value="overview" className="data-[state=active]:bg-blue-600/20 data-[state=active]:text-blue-400">
                <BarChart3 className="h-4 w-4 mr-2" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="partners" className="data-[state=active]:bg-blue-600/20 data-[state=active]:text-blue-400">
                <Building2 className="h-4 w-4 mr-2" />
                Partners
              </TabsTrigger>
              <TabsTrigger value="uploads" className="data-[state=active]:bg-blue-600/20 data-[state=active]:text-blue-400">
                <FileIcon className="h-4 w-4 mr-2" />
                Uploads
              </TabsTrigger>
              <TabsTrigger value="upload-new" className="data-[state=active]:bg-blue-600/20 data-[state=active]:text-blue-400">
                <Upload className="h-4 w-4 mr-2" />
                Upload New
              </TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card className="bg-slate-800/50 border-slate-700">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-slate-300">Total Partners</CardTitle>
                    <Building2 className="h-4 w-4 text-blue-400" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-white">{partners.length}</div>
                  </CardContent>
                </Card>

                <Card className="bg-slate-800/50 border-slate-700">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-slate-300">Total Files</CardTitle>
                    <FileIcon className="h-4 w-4 text-green-400" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-white">{uploads.length}</div>
                  </CardContent>
                </Card>

                <Card className="bg-slate-800/50 border-slate-700">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-slate-300">Total Records</CardTitle>
                    <Database className="h-4 w-4 text-purple-400" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-white">
                      {partners.reduce((sum, p) => sum + p.recordsCount, 0).toLocaleString()}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-slate-800/50 border-slate-700">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-slate-300">Total Revenue</CardTitle>
                    <DollarSign className="h-4 w-4 text-yellow-400" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-white">
                      {formatCurrency(partners.reduce((sum, p) => sum + p.revenue, 0))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Quick Actions */}
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Settings className="h-5 w-5" />
                    Quick Actions
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button 
                          variant="outline" 
                          className="bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600/50"
                          disabled={uploads.length === 0}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete Recent File
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="bg-slate-800 border-slate-700">
                        <DialogHeader>
                          <DialogTitle className="text-white">Delete Most Recent File</DialogTitle>
                          <DialogDescription className="text-slate-300">
                            This will permanently delete the most recently uploaded file and all its associated data.
                            {uploads.length > 0 && (
                              <div className="mt-2 p-2 bg-slate-700/50 rounded">
                                <strong>File to delete:</strong> {uploads[0]?.originalName}
                              </div>
                            )}
                          </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                          <Button
                            variant="destructive"
                            onClick={handleDeleteRecentFile}
                            disabled={uploads.length === 0}
                          >
                            Delete File
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>

                    <Dialog>
                      <DialogTrigger asChild>
                        <Button 
                          variant="outline" 
                          className="bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600/50"
                          disabled={partners.length === 0}
                        >
                          <Building2 className="h-4 w-4 mr-2" />
                          Delete Partner Data
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="bg-slate-800 border-slate-700">
                        <DialogHeader>
                          <DialogTitle className="text-white">Delete Partner Data</DialogTitle>
                          <DialogDescription className="text-slate-300">
                            Select a partner to delete all their data permanently.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <Select>
                            <SelectTrigger className="bg-slate-700 border-slate-600">
                              <SelectValue placeholder="Select partner to delete" />
                            </SelectTrigger>
                            <SelectContent className="bg-slate-700 border-slate-600">
                              {partners.map((partner) => (
                                <SelectItem key={partner.id} value={partner.id}>
                                  {partner.name} ({partner.fileCount} files)
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <DialogFooter>
                          <Button variant="destructive">
                            Delete Partner Data
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>

                    <Dialog>
                      <DialogTrigger asChild>
                        <Button 
                          variant="destructive"
                          className="bg-red-900/20 border-red-800 text-red-400 hover:bg-red-900/30"
                        >
                          <AlertTriangle className="h-4 w-4 mr-2" />
                          Delete All Data
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="bg-slate-800 border-slate-700">
                        <DialogHeader>
                          <DialogTitle className="text-white">Delete All Data</DialogTitle>
                          <DialogDescription className="text-slate-300">
                            <Alert className="bg-red-900/20 border-red-800">
                              <AlertTriangle className="h-4 w-4" />
                              <AlertDescription className="text-red-400">
                                <strong>Warning:</strong> This will permanently delete ALL data in the system including all partners, files, and analysis results. This action cannot be undone.
                              </AlertDescription>
                            </Alert>
                          </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                          <Button
                            variant="destructive"
                            onClick={handleDeleteAllData}
                            className="bg-red-900 hover:bg-red-800"
                          >
                            DELETE ALL DATA
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Partners Tab */}
            <TabsContent value="partners" className="space-y-6">
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    Partner Data Overview
                  </CardTitle>
                  <CardDescription className="text-slate-300">
                    View key dataset attributes for each partner
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center space-x-2">
                      <Search className="h-4 w-4 text-slate-400" />
                      <Input
                        placeholder="Search partners..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="bg-slate-700 border-slate-600 text-white"
                      />
                    </div>

                    <div className="rounded-md border border-slate-700">
                      <Table>
                        <TableHeader className="bg-slate-700/50">
                          <TableRow className="border-slate-600">
                            <TableHead className="text-slate-300">Partner</TableHead>
                            <TableHead className="text-slate-300">Vertical</TableHead>
                            <TableHead className="text-slate-300">Transaction Type</TableHead>
                            <TableHead className="text-slate-300">Volume</TableHead>
                            <TableHead className="text-slate-300">Revenue</TableHead>
                            <TableHead className="text-slate-300">Date Range</TableHead>
                            <TableHead className="text-slate-300">CPA</TableHead>
                            <TableHead className="text-slate-300">Files</TableHead>
                            <TableHead className="text-slate-300">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredPartners.map((partner) => (
                            <TableRow key={partner.id} className="border-slate-700 hover:bg-slate-700/30">
                              <TableCell className="text-white font-medium">{partner.name}</TableCell>
                              <TableCell>
                                <Badge variant="outline" className="border-blue-600 text-blue-400">
                                  {partner.vertical}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline" className="border-green-600 text-green-400">
                                  {partner.transactionType}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-slate-300">{partner.volume.toLocaleString()}</TableCell>
                              <TableCell className="text-slate-300">{formatCurrency(partner.revenue)}</TableCell>
                              <TableCell className="text-slate-300">
                                <div className="text-xs">
                                  <div>{formatDate(partner.earliestDate)}</div>
                                  <div className="text-slate-500">to {formatDate(partner.latestDate)}</div>
                                </div>
                              </TableCell>
                              <TableCell className="text-slate-300">{formatCurrency(partner.cpa)}</TableCell>
                              <TableCell className="text-slate-300">{partner.fileCount}</TableCell>
                              <TableCell>
                                <Dialog>
                                  <DialogTrigger asChild>
                                    <Button variant="ghost" size="sm" className="text-red-400 hover:text-red-300">
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent className="bg-slate-800 border-slate-700">
                                    <DialogHeader>
                                      <DialogTitle className="text-white">Delete Partner Data</DialogTitle>
                                      <DialogDescription className="text-slate-300">
                                        Delete all data for <strong>{partner.name}</strong>? This will remove {partner.fileCount} files and {partner.recordsCount} records.
                                      </DialogDescription>
                                    </DialogHeader>
                                    <DialogFooter>
                                      <Button
                                        variant="destructive"
                                        onClick={() => handleDeletePartnerData(partner.id, partner.name)}
                                      >
                                        Delete Partner Data
                                      </Button>
                                    </DialogFooter>
                                  </DialogContent>
                                </Dialog>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Uploads Tab */}
            <TabsContent value="uploads" className="space-y-6">
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <FileIcon className="h-5 w-5" />
                    Recent Uploads
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="rounded-md border border-slate-700">
                    <Table>
                      <TableHeader className="bg-slate-700/50">
                        <TableRow className="border-slate-600">
                          <TableHead className="text-slate-300">File Name</TableHead>
                          <TableHead className="text-slate-300">Partner</TableHead>
                          <TableHead className="text-slate-300">Rows</TableHead>
                          <TableHead className="text-slate-300">Upload Date</TableHead>
                          <TableHead className="text-slate-300">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {uploads.slice(0, 10).map((upload) => (
                          <TableRow key={upload.id} className="border-slate-700 hover:bg-slate-700/30">
                            <TableCell className="text-white font-medium">{upload.originalName}</TableCell>
                            <TableCell className="text-slate-300">{upload.partnerName}</TableCell>
                            <TableCell className="text-slate-300">{upload.totalRows?.toLocaleString() || 'N/A'}</TableCell>
                            <TableCell className="text-slate-300">{formatDate(upload.uploadedAt)}</TableCell>
                            <TableCell>
                              <Badge 
                                variant={upload.status === 'completed' ? 'default' : 'destructive'}
                                className={upload.status === 'completed' ? 'bg-green-900/20 text-green-400 border-green-600' : ''}
                              >
                                {upload.status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Upload New Tab */}
            <TabsContent value="upload-new" className="space-y-6">
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Upload className="h-5 w-5" />
                    Upload New Data File
                  </CardTitle>
                  <CardDescription className="text-slate-300">
                    Upload HPO redirect disposition data (CSV format)
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label className="text-slate-300">Partner Name</Label>
                      <Input
                        value={partnerName}
                        onChange={(e) => setPartnerName(e.target.value)}
                        placeholder="Enter partner name (e.g., Health Plan One)"
                        className="bg-slate-700 border-slate-600 text-white"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-slate-300">Data File</Label>
                      <div
                        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                          dragOver
                            ? 'border-blue-400 bg-blue-400/10'
                            : 'border-slate-600 hover:border-slate-500'
                        }`}
                        onDrop={handleDrop}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                      >
                        {selectedFile ? (
                          <div className="space-y-2">
                            <FileText className="h-12 w-12 text-green-400 mx-auto" />
                            <p className="text-green-400 font-medium">{selectedFile.name}</p>
                            <p className="text-slate-400 text-sm">
                              {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                            </p>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedFile(null)}
                              className="text-slate-400 hover:text-white"
                            >
                              <X className="h-4 w-4 mr-1" />
                              Remove
                            </Button>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <Upload className="h-12 w-12 text-slate-400 mx-auto" />
                            <p className="text-slate-300">Drop your CSV file here or click to browse</p>
                            <input
                              type="file"
                              accept=".csv"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) setSelectedFile(file);
                              }}
                              className="hidden"
                              id="file-upload"
                            />
                            <Label
                              htmlFor="file-upload"
                              className="inline-block cursor-pointer bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-md text-slate-300"
                            >
                              Browse Files
                            </Label>
                          </div>
                        )}
                      </div>
                    </div>

                    <Button
                      onClick={handleFileUpload}
                      disabled={!selectedFile || !partnerName.trim() || uploading}
                      className="w-full bg-blue-600 hover:bg-blue-700"
                    >
                      {uploading ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="h-4 w-4 mr-2" />
                          Upload File
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </motion.div>
      </div>
    </div>
  );
}
