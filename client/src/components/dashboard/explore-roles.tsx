import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { Search, Filter } from 'lucide-react';

export default function ExploreRoles() {
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const { data: documents, isLoading } = useQuery({
    queryKey: ['/api/documents', { department: departmentFilter, level: levelFilter }],
    queryFn: () => apiService.getDocuments({ 
      department: (departmentFilter && departmentFilter !== 'all-departments') ? departmentFilter : undefined, 
      level: (levelFilter && levelFilter !== 'all-levels') ? levelFilter : undefined 
    }),
  });

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    try {
      const results = await apiService.searchDocuments(searchQuery);
      setSearchResults(results);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const displayDocuments = searchQuery ? searchResults : (documents || []);
  const departments = Array.from(new Set(documents?.map(d => d.department).filter(Boolean))) as string[];
  const levels = Array.from(new Set(documents?.map(d => d.level).filter(Boolean))) as string[];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Explore Career Opportunities
          </CardTitle>
          <CardDescription>
            Search and filter available job roles to discover your next career move
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search roles (e.g., 'software engineer', 'product manager')"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={handleKeyPress}
              />
            </div>
            <Button onClick={handleSearch} disabled={isSearching}>
              {isSearching ? 'Searching...' : 'Search'}
            </Button>
          </div>

          <div className="flex gap-4">
            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="All Departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-departments">All Departments</SelectItem>
                {departments.map((dept) => (
                  <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={levelFilter} onValueChange={setLevelFilter}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="All Levels" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-levels">All Levels</SelectItem>
                {levels.map((level) => (
                  <SelectItem key={level} value={level}>{level}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {(departmentFilter && departmentFilter !== 'all-departments') || (levelFilter && levelFilter !== 'all-levels') ? (
              <Button
                variant="outline"
                onClick={() => {
                  setDepartmentFilter('');
                  setLevelFilter('');
                }}
              >
                Clear Filters
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : displayDocuments.length > 0 ? (
          displayDocuments.map((doc) => (
            <Card key={doc.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{doc.title}</CardTitle>
                    <CardDescription className="mt-1">
                      {doc.filename}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    {doc.department && (
                      <Badge variant="secondary">{doc.department}</Badge>
                    )}
                    {doc.level && (
                      <Badge variant="outline">{doc.level}</Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              {doc.relevantContent && doc.relevantContent.length > 0 && (
                <CardContent>
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-gray-700">Relevant Content:</h4>
                    {doc.relevantContent.map((content: string, index: number) => (
                      <div key={index} className="text-sm text-gray-600 bg-gray-50 p-2 rounded">
                        {content}
                      </div>
                    ))}
                  </div>
                </CardContent>
              )}
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="text-center py-8">
              <div className="text-gray-500">
                {searchQuery ? 'No roles found matching your search.' : 'No role documents available yet.'}
              </div>
              {searchQuery && (
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchResults([]);
                  }}
                >
                  Clear Search
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
