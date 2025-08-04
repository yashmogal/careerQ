import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { Search, Filter, TrendingUp, MapPin, Clock } from 'lucide-react';

export default function ExploreRoles() {
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all-departments');
  const [levelFilter, setLevelFilter] = useState('all-levels');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedRole, setSelectedRole] = useState<string>('');
  const { toast } = useToast();

  // Debounced search effect
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery.trim()) {
        handleSearch();
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  const { data: documents, isLoading } = useQuery({
    queryKey: ['/api/documents', { department: departmentFilter, level: levelFilter }],
    queryFn: () => apiService.getDocuments({ 
      department: (departmentFilter && departmentFilter !== 'all-departments') ? departmentFilter : undefined, 
      level: (levelFilter && levelFilter !== 'all-levels') ? levelFilter : undefined 
    }),
  });

  const transitionMutation = useMutation({
    mutationFn: (data: {targetRole: string, requiredSkills: string[]}) => 
      apiService.analyzeSkillGap(data.targetRole, data.requiredSkills),
    onSuccess: (result) => {
      toast({
        title: "Transition Roadmap Generated",
        description: `Your roadmap to become a ${result.targetRole} has been created!`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to generate transition roadmap. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const results = await apiService.searchDocuments(searchQuery);
      // Filter results to ensure they're relevant to the search query
      const filteredResults = (results || []).filter(doc => {
        const searchTerm = searchQuery.toLowerCase();
        return (
          doc.title.toLowerCase().includes(searchTerm) ||
          (doc.filename && doc.filename.toLowerCase().includes(searchTerm)) ||
          (doc.department && doc.department.toLowerCase().includes(searchTerm)) ||
          (doc.relevantContent && doc.relevantContent.some((content: string) => 
            content.toLowerCase().includes(searchTerm)
          ))
        );
      });
      setSearchResults(filteredResults);
    } catch (error) {
      console.error('Search failed:', error);
      toast({
        title: "Search Error",
        description: "Failed to search documents. Please try again.",
        variant: "destructive",
      });
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const handleGenerateRoadmap = (roleTitle: string) => {
    // Extract potential skills from the role title and generate a basic skill set
    const commonSkills = getSkillsForRole(roleTitle);
    transitionMutation.mutate({
      targetRole: roleTitle,
      requiredSkills: commonSkills
    });
    setSelectedRole(roleTitle);
  };

  const getSkillsForRole = (roleTitle: string): string[] => {
    const title = roleTitle.toLowerCase();
    if (title.includes('software') || title.includes('developer') || title.includes('engineer')) {
      return ['Programming', 'Problem Solving', 'System Design', 'Testing', 'Version Control'];
    }
    if (title.includes('product') || title.includes('manager')) {
      return ['Strategy', 'Leadership', 'Communication', 'Analytics', 'Project Management'];
    }
    if (title.includes('data') || title.includes('analyst')) {
      return ['SQL', 'Python', 'Statistics', 'Data Visualization', 'Business Intelligence'];
    }
    if (title.includes('design') || title.includes('ui') || title.includes('ux')) {
      return ['Design Tools', 'User Research', 'Prototyping', 'Visual Design', 'User Experience'];
    }
    return ['Communication', 'Problem Solving', 'Team Collaboration', 'Technical Skills', 'Domain Knowledge'];
  };

  const displayDocuments = searchQuery ? searchResults : (documents || []);
  const departments = Array.from(new Set(documents?.map(d => d.department).filter(Boolean))) as string[];
  const levels = Array.from(new Set(documents?.map(d => d.level).filter(Boolean))) as string[];

  // Get featured career opportunities (latest or most popular roles)
  const featuredOpportunities = documents?.slice(0, 6) || [];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Explore Career Opportunities
          </CardTitle>
          <CardDescription>
            Discover your next career move and get personalized transition roadmaps
          </CardDescription>
        </CardHeader>
      </Card>

      <Tabs defaultValue="opportunities" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="opportunities">Career Opportunities</TabsTrigger>
          <TabsTrigger value="search">Advanced Search</TabsTrigger>
        </TabsList>

        <TabsContent value="opportunities" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Featured Career Opportunities
              </CardTitle>
              <CardDescription>
                Explore trending roles and career paths within your organization
              </CardDescription>
            </CardHeader>
            <CardContent>
              {featuredOpportunities.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {featuredOpportunities.map((opportunity) => (
                    <Card key={opportunity.id} className="hover:shadow-md transition-shadow">
                      <CardHeader className="pb-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="text-base">{opportunity.title}</CardTitle>
                            <div className="flex gap-2 mt-2">
                              {opportunity.department && (
                                <Badge variant="secondary" className="text-xs">{opportunity.department}</Badge>
                              )}
                              {opportunity.level && (
                                <Badge variant="outline" className="text-xs">{opportunity.level}</Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="space-y-3">
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <MapPin className="h-4 w-4" />
                            <span>{opportunity.department || 'Multiple Departments'}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <Clock className="h-4 w-4" />
                            <span>Apply anytime</span>
                          </div>
                          <Button 
                            className="w-full"
                            onClick={() => handleGenerateRoadmap(opportunity.title)}
                            disabled={transitionMutation.isPending}
                          >
                            {transitionMutation.isPending && selectedRole === opportunity.title 
                              ? 'Generating...' 
                              : 'Get Transition Roadmap'
                            }
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No career opportunities available yet. Check back later for new openings.
                </div>
              )}
            </CardContent>
          </Card>

          {transitionMutation.data && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-green-600">
                    Your Transition Roadmap to {transitionMutation.data.targetRole}
                  </CardTitle>
                  <CardDescription>
                    Here's your personalized path to transition into this role
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => transitionMutation.reset()}
                >
                  Back to Roles
                </Button>
              </CardHeader>
              <CardContent className="max-h-96 overflow-y-auto">
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium text-red-600 mb-2">Skills to Develop:</h4>
                    <div className="flex flex-wrap gap-2">
                      {transitionMutation.data.missingSkills.map((skill: string) => (
                        <Badge key={skill} variant="destructive" className="text-xs">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium text-green-600 mb-2">Learning Roadmap:</h4>
                    <div className="space-y-3">
                      {transitionMutation.data.roadmap.map((phase: any, index: number) => (
                        <div key={index} className="border rounded-lg p-4">
                          <h5 className="font-medium">{phase.step}</h5>
                          <p className="text-sm text-gray-600 mt-1">Timeline: {phase.timeline}</p>
                          {phase.description && (
                            <p className="text-sm text-gray-700 mt-1">{phase.description}</p>
                          )}
                          <div className="flex flex-wrap gap-1 mt-2">
                            {phase.skills.map((skill: string) => (
                              <Badge key={skill} variant="outline" className="text-xs">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                          {phase.resources && (
                            <div className="mt-2">
                              <p className="text-xs text-gray-500 mb-1">Recommended Resources:</p>
                              <div className="flex flex-wrap gap-1">
                                {phase.resources.map((resource: string, idx: number) => (
                                  <span key={idx} className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded">
                                    {resource}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="search" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Advanced Role Search</CardTitle>
              <CardDescription>
                Search and filter all available roles in detail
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
                <Button onClick={handleSearch} disabled={isSearching} variant="outline">
                  {isSearching ? 'Searching...' : 'Manual Search'}
                </Button>
              </div>

              <div className="flex gap-4">
                <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="All Departments" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all-departments">All Departments</SelectItem>
                    {departments.filter(dept => dept && dept.trim() !== '').map((dept) => (
                      <SelectItem key={dept} value={dept || 'unknown'}>{dept}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={levelFilter} onValueChange={setLevelFilter}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="All Levels" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all-levels">All Levels</SelectItem>
                    {levels.filter(level => level && level.trim() !== '').map((level) => (
                      <SelectItem key={level} value={level || 'unknown'}>{level}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {(departmentFilter && departmentFilter !== 'all-departments') || (levelFilter && levelFilter !== 'all-levels') ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setDepartmentFilter('all-departments');
                      setLevelFilter('all-levels');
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
                  <CardContent>
                    <div className="space-y-3">
                      {doc.relevantContent && doc.relevantContent.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium text-gray-700">Relevant Content:</h4>
                          {doc.relevantContent.map((content: string, index: number) => (
                            <div key={index} className="text-sm text-gray-600 bg-gray-50 p-2 rounded">
                              {content}
                            </div>
                          ))}
                        </div>
                      )}
                      <Button 
                        onClick={() => handleGenerateRoadmap(doc.title)}
                        disabled={transitionMutation.isPending}
                        className="w-full"
                      >
                        {transitionMutation.isPending && selectedRole === doc.title 
                          ? 'Generating...' 
                          : 'Get Transition Roadmap'
                        }
                      </Button>
                    </div>
                  </CardContent>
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
        </TabsContent>
      </Tabs>
    </div>
  );
}