import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useQuery, useMutation } from '@tanstack/react-query';
import { authenticatedRequest } from '@/lib/auth';
import { apiService } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/queryClient';
import { User, Settings, Target, TrendingUp, X, Plus } from 'lucide-react';

export default function UserProfile() {
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [isSkillGapOpen, setIsSkillGapOpen] = useState(false);
  const [newSkill, setNewSkill] = useState('');
  const [newGoal, setNewGoal] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [requiredSkills, setRequiredSkills] = useState('');
  const [skillGapResult, setSkillGapResult] = useState<any>(null);

  const [profile, setProfile] = useState({
    skills: [] as string[],
    goals: [] as string[]
  });

  const { data: user, isLoading } = useQuery({
    queryKey: ['/api/auth/me'],
    queryFn: async () => {
      const response = await authenticatedRequest('GET', '/api/auth/me');
      return response.json();
    },
  });

  useEffect(() => {
    if (user) {
      setProfile({
        skills: user.skills || [],
        goals: user.goals || []
      });
    }
  }, [user]);

  const updateProfileMutation = useMutation({
    mutationFn: (data: { skills: string[]; goals: string[] }) => 
      apiService.updateProfile(data.skills, data.goals),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      setIsEditing(false);
      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update profile.",
        variant: "destructive",
      });
    },
  });

  const skillGapMutation = useMutation({
    mutationFn: (data: { targetRole: string; requiredSkills: string[] }) =>
      apiService.analyzeSkillGap(data.targetRole, data.requiredSkills),
    onSuccess: (result) => {
      setSkillGapResult(result);
      toast({
        title: "Skill Gap Analysis Complete",
        description: "Your personalized career roadmap has been generated.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to analyze skill gap.",
        variant: "destructive",
      });
    },
  });

  const handleSaveProfile = () => {
    updateProfileMutation.mutate(profile);
  };

  const addSkill = () => {
    if (newSkill.trim() && !profile.skills.includes(newSkill.trim())) {
      setProfile({
        ...profile,
        skills: [...profile.skills, newSkill.trim()]
      });
      setNewSkill('');
    }
  };

  const removeSkill = (skill: string) => {
    setProfile({
      ...profile,
      skills: profile.skills.filter(s => s !== skill)
    });
  };

  const addGoal = () => {
    if (newGoal.trim() && !profile.goals.includes(newGoal.trim())) {
      setProfile({
        ...profile,
        goals: [...profile.goals, newGoal.trim()]
      });
      setNewGoal('');
    }
  };

  const removeGoal = (goal: string) => {
    setProfile({
      ...profile,
      goals: profile.goals.filter(g => g !== goal)
    });
  };

  const handleSkillGapAnalysis = () => {
    if (!targetRole.trim() || !requiredSkills.trim()) {
      toast({
        title: "Validation Error",
        description: "Please fill in both target role and required skills.",
        variant: "destructive",
      });
      return;
    }

    const skillsArray = requiredSkills.split(',').map(s => s.trim()).filter(s => s);
    skillGapMutation.mutate({
      targetRole: targetRole.trim(),
      requiredSkills: skillsArray
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                My Profile
              </CardTitle>
              <CardDescription>
                Manage your skills, goals, and career preferences
              </CardDescription>
            </div>
            <Button
              variant={isEditing ? "default" : "outline"}
              onClick={() => isEditing ? handleSaveProfile() : setIsEditing(!isEditing)}
              disabled={updateProfileMutation.isPending}
            >
              <Settings className="h-4 w-4 mr-2" />
              {isEditing ? (updateProfileMutation.isPending ? 'Saving...' : 'Save Changes') : 'Edit Profile'}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-base font-medium">Basic Information</Label>
              <div className="mt-2 space-y-2 text-sm">
                <div><strong>Name:</strong> {user?.name}</div>
                <div><strong>Email:</strong> {user?.email}</div>
                <div><strong>Department:</strong> {user?.department || 'Not specified'}</div>
                <div><strong>Current Role:</strong> {user?.currentRole || 'Not specified'}</div>
              </div>
            </div>
          </div>

          <div>
            <Label className="text-base font-medium">Skills</Label>
            <div className="mt-2">
              <div className="flex flex-wrap gap-2 mb-3">
                {profile.skills.map(skill => (
                  <Badge key={skill} variant="secondary" className="flex items-center gap-1">
                    {skill}
                    {isEditing && (
                      <X 
                        className="h-3 w-3 cursor-pointer" 
                        onClick={() => removeSkill(skill)}
                      />
                    )}
                  </Badge>
                ))}
              </div>
              {isEditing && (
                <div className="flex gap-2">
                  <Input
                    placeholder="Add a skill"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addSkill()}
                  />
                  <Button size="sm" onClick={addSkill}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>

          <div>
            <Label className="text-base font-medium">Career Goals</Label>
            <div className="mt-2">
              <div className="space-y-2 mb-3">
                {profile.goals.map(goal => (
                  <div key={goal} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <span className="text-sm">{goal}</span>
                    {isEditing && (
                      <X 
                        className="h-4 w-4 cursor-pointer text-gray-500" 
                        onClick={() => removeGoal(goal)}
                      />
                    )}
                  </div>
                ))}
              </div>
              {isEditing && (
                <div className="flex gap-2">
                  <Input
                    placeholder="Add a career goal"
                    value={newGoal}
                    onChange={(e) => setNewGoal(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addGoal()}
                  />
                  <Button size="sm" onClick={addGoal}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            PersonaPath - Skill Gap Analysis
          </CardTitle>
          <CardDescription>
            Analyze your skill gaps for target roles and get a personalized roadmap
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Dialog open={isSkillGapOpen} onOpenChange={setIsSkillGapOpen}>
            <DialogTrigger asChild>
              <Button>
                <TrendingUp className="h-4 w-4 mr-2" />
                Analyze Skill Gap
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-5xl max-h-[95vh] overflow-hidden flex flex-col">
              <DialogHeader className="flex-shrink-0">
                <DialogTitle>Skill Gap Analysis</DialogTitle>
                <DialogDescription>
                  Enter your target role and required skills to get a personalized career roadmap
                </DialogDescription>
              </DialogHeader>
              <div className="flex flex-col space-y-4 min-h-0 flex-1">
                <div className="flex-shrink-0 space-y-4">
                  <div>
                    <Label htmlFor="targetRole">Target Role</Label>
                    <Input
                      id="targetRole"
                      placeholder="e.g., Senior Software Engineer, Product Manager"
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="requiredSkills">Required Skills (comma-separated)</Label>
                    <Textarea
                      id="requiredSkills"
                      placeholder="e.g., Python, Machine Learning, System Design, Team Leadership"
                      value={requiredSkills}
                      onChange={(e) => setRequiredSkills(e.target.value)}
                      rows={3}
                    />
                  </div>
                  <Button 
                    onClick={handleSkillGapAnalysis}
                    disabled={skillGapMutation.isPending}
                    className="w-full"
                  >
                    {skillGapMutation.isPending ? 'Analyzing...' : 'Generate Roadmap'}
                  </Button>
                </div>

                {skillGapResult && (
                  <div className="flex-1 min-h-0 border rounded-lg">
                    <ScrollArea className="h-[60vh] w-full">
                      <div className="space-y-4 p-4">
                        <h3 className="text-lg font-semibold">Your Career Roadmap</h3>
                      
                      <div className="space-y-4">
                        <div>
                          <h4 className="font-medium text-red-600 mb-2">Skills to Develop:</h4>
                          <div className="flex flex-wrap gap-2">
                            {skillGapResult.missingSkills.map((skill: string) => (
                              <Badge key={skill} variant="destructive">{skill}</Badge>
                            ))}
                          </div>
                        </div>

                        <div>
                          <h4 className="font-medium text-green-600 mb-2">Learning Roadmap:</h4>
                          <div className="space-y-3">
                            {skillGapResult.roadmap.map((phase: any, index: number) => (
                              <div key={index} className="border rounded-lg p-4 bg-gray-50">
                                <div className="flex items-start justify-between mb-2">
                                  <h5 className="font-medium text-lg">{phase.step}</h5>
                                  <Badge variant="outline" className="ml-2">
                                    {phase.timeline}
                                  </Badge>
                                </div>
                                
                                {phase.description && (
                                  <p className="text-sm text-gray-600 mb-3">{phase.description}</p>
                                )}
                                
                                <div className="mb-3">
                                  <span className="text-sm font-medium text-gray-700">Skills to focus on:</span>
                                  <div className="flex flex-wrap gap-1 mt-1">
                                    {phase.skills.map((skill: string) => (
                                      <Badge key={skill} variant="outline" className="text-xs">
                                        {skill}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>

                                {phase.resources && phase.resources.length > 0 && (
                                  <div>
                                    <span className="text-sm font-medium text-gray-700">Recommended resources:</span>
                                    <div className="flex flex-wrap gap-1 mt-1">
                                      {phase.resources.map((resource: string, idx: number) => (
                                        <Badge key={idx} variant="secondary" className="text-xs">
                                          {resource}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                      </div>
                    </ScrollArea>
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    </div>
  );
}
