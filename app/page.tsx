'use client'

import { useState } from 'react'
import { callAIAgent, AIAgentResponse } from '@/lib/aiAgent'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { FiEdit3, FiCopy, FiDownload, FiRefreshCw, FiCheckCircle, FiAlertCircle, FiLoader } from 'react-icons/fi'

// Theme configuration - Editorial Design System
const THEME_VARS = {
  '--background': '0 0% 98%',
  '--foreground': '0 0% 8%',
  '--card': '0 0% 100%',
  '--card-foreground': '0 0% 8%',
  '--primary': '0 0% 8%',
  '--primary-foreground': '0 0% 98%',
  '--secondary': '0 0% 94%',
  '--secondary-foreground': '0 0% 12%',
  '--accent': '0 80% 45%',
  '--accent-foreground': '0 0% 98%',
  '--muted': '0 0% 92%',
  '--muted-foreground': '0 0% 40%',
  '--border': '0 0% 85%',
  '--input': '0 0% 80%',
} as React.CSSProperties

// Manager Agent ID
const MANAGER_AGENT_ID = '698df803d91809445d810b6c'

// TypeScript interfaces from response schemas
interface ManagerResponse {
  final_post?: string
  quality_score?: number
  evaluation_feedback?: string
  research_summary?: string
}

interface GeneratedResult {
  post: string
  score: number
  feedback: string
  imageUrl: string | null
  researchSummary: string
}

// Pipeline stages
const PIPELINE_STAGES = [
  { name: 'Research', description: 'Gathering insights and data' },
  { name: 'Writing', description: 'Crafting initial content' },
  { name: 'Validating', description: 'Checking authenticity' },
  { name: 'Fact Checking', description: 'Verifying claims' },
  { name: 'Humanizing', description: 'Adding natural voice' },
  { name: 'Visualizing', description: 'Creating image' },
  { name: 'Evaluating', description: 'Assessing quality' },
]

// Markdown renderer for post content
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-3">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-serif font-semibold text-base mt-4 mb-2 tracking-tight">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-serif font-bold text-lg mt-4 mb-2 tracking-tight">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-serif font-bold text-xl mt-5 mb-3 tracking-tight">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-6 list-disc text-sm font-sans leading-relaxed">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-6 list-decimal text-sm font-sans leading-relaxed">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-2" />
        return (
          <p key={i} className="text-sm font-sans leading-relaxed">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

// Sample data for demo mode
const SAMPLE_DATA: GeneratedResult = {
  post: `The future of AI in business isn't about replacing humans—it's about amplification.

I've spent the last 6 months studying how top-performing teams integrate AI into their workflows, and the pattern is clear:

🔹 The best results come from human creativity + AI execution
🔹 Teams that embrace AI tools are 3x more productive
🔹 But only when they focus on the right problems

Here's what separates winners from the rest:

**1. They start with strategy, not tools**
Don't ask "What can AI do?" Ask "What problems slow us down?"

**2. They treat AI as a collaborator**
The magic happens when humans set direction and AI handles repetition.

**3. They invest in learning**
Top teams dedicate 20% of time to AI skill-building.

The transformation isn't coming—it's already here.

The question is: Are you leading it, or watching from the sidelines?

#AI #BusinessStrategy #FutureOfWork #Leadership`,
  score: 87,
  feedback: `**Strengths:**
- Strong hook that challenges common assumptions
- Clear structure with numbered insights
- Personal credibility ("6 months studying")
- Actionable takeaways
- Engaging question to drive comments

**Areas for Improvement:**
- Could include a specific success story or data point
- Consider adding a call-to-action beyond the rhetorical question
- Hashtags could be more specific to niche audience`,
  imageUrl: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&h=600&fit=crop',
  researchSummary: 'Research findings indicate growing adoption of AI tools in enterprise workflows, with productivity gains averaging 40-60% across knowledge work sectors.',
}

export default function Home() {
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [currentStage, setCurrentStage] = useState(0)
  const [result, setResult] = useState<GeneratedResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showSampleData, setShowSampleData] = useState(false)
  const [copied, setCopied] = useState(false)

  const charCount = input.length
  const charLimit = 500

  // Handle generation
  const handleGenerate = async () => {
    if (input.trim().length < 10) {
      setError('Please enter at least 10 characters')
      return
    }

    setLoading(true)
    setError(null)
    setResult(null)
    setCurrentStage(0)

    // Simulate pipeline progress
    const progressInterval = setInterval(() => {
      setCurrentStage((prev) => {
        if (prev < PIPELINE_STAGES.length - 1) {
          return prev + 1
        }
        return prev
      })
    }, 3000)

    try {
      const response: AIAgentResponse = await callAIAgent(input, MANAGER_AGENT_ID)

      clearInterval(progressInterval)

      if (response.success) {
        const data = response.response?.result as ManagerResponse
        const imageUrl = Array.isArray(response.module_outputs?.artifact_files)
          ? response.module_outputs.artifact_files[0]?.file_url ?? null
          : null

        setResult({
          post: data?.final_post ?? '',
          score: data?.quality_score ?? 0,
          feedback: data?.evaluation_feedback ?? '',
          imageUrl: imageUrl,
          researchSummary: data?.research_summary ?? '',
        })
        setCurrentStage(PIPELINE_STAGES.length - 1)
      } else {
        setError(response.error ?? 'Failed to generate post. Please try again.')
      }
    } catch (err) {
      clearInterval(progressInterval)
      setError(err instanceof Error ? err.message : 'An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  // Handle copy to clipboard
  const handleCopy = async () => {
    const textToCopy = showSampleData ? SAMPLE_DATA.post : (result?.post ?? '')
    try {
      await navigator.clipboard.writeText(textToCopy)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  // Handle image download
  const handleDownload = () => {
    const imageUrl = showSampleData ? SAMPLE_DATA.imageUrl : result?.imageUrl
    if (!imageUrl) return

    const link = document.createElement('a')
    link.href = imageUrl
    link.download = 'linkedin-post-image.png'
    link.target = '_blank'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Handle regenerate
  const handleRegenerate = () => {
    setInput('')
    setResult(null)
    setError(null)
    setCurrentStage(0)
    setShowSampleData(false)
  }

  // Get quality score color
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'bg-green-600 text-white'
    if (score >= 60) return 'bg-amber-600 text-white'
    return 'bg-red-600 text-white'
  }

  const displayResult = showSampleData ? SAMPLE_DATA : result

  return (
    <div style={THEME_VARS} className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Header */}
        <header className="mb-12 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <FiEdit3 className="w-8 h-8 text-accent" />
            <h1 className="text-4xl font-serif font-bold tracking-tight text-foreground">
              LinkedIn Post Forge
            </h1>
          </div>
          <p className="text-muted-foreground font-sans text-base leading-relaxed max-w-2xl mx-auto">
            Transform ideas into engaging LinkedIn posts with AI-powered research, writing, fact-checking, and visual generation.
          </p>

          {/* Sample Data Toggle */}
          <div className="mt-6 flex items-center justify-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showSampleData}
                onChange={(e) => setShowSampleData(e.target.checked)}
                className="w-4 h-4 rounded-none border-border"
              />
              <span className="text-sm font-sans text-muted-foreground">Show Sample Data</span>
            </label>
          </div>
        </header>

        {/* Input Section */}
        <Card className="mb-8 border-border rounded-none shadow-none">
          <CardHeader>
            <CardTitle className="font-serif text-2xl tracking-tight">Create Your Post</CardTitle>
            <CardDescription className="font-sans">
              Enter a topic or paste a LinkedIn post URL to generate optimized content
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Enter your topic or paste a LinkedIn post URL..."
                className="min-h-[120px] font-sans text-sm border-border rounded-none resize-none"
                maxLength={charLimit}
                disabled={loading}
              />
              <div className="absolute bottom-3 right-3 text-xs text-muted-foreground font-sans">
                {charCount}/{charLimit}
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 p-4 bg-red-50 border border-red-200 rounded-none">
                <FiAlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-800 font-sans">{error}</p>
              </div>
            )}

            <Button
              onClick={handleGenerate}
              disabled={loading || input.trim().length < 10}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 rounded-none font-sans font-medium"
            >
              {loading ? (
                <>
                  <FiLoader className="w-4 h-4 mr-2 animate-spin" />
                  Generating Post...
                </>
              ) : (
                <>
                  <FiEdit3 className="w-4 h-4 mr-2" />
                  Generate Post
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Progress Panel */}
        {loading && (
          <Card className="mb-8 border-border rounded-none shadow-none">
            <CardHeader>
              <CardTitle className="font-serif text-xl tracking-tight">Pipeline Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {PIPELINE_STAGES.map((stage, index) => {
                  const isActive = index === currentStage
                  const isComplete = index < currentStage

                  return (
                    <div
                      key={stage.name}
                      className={`flex items-center gap-3 p-3 border ${
                        isActive
                          ? 'border-accent bg-accent/5'
                          : isComplete
                          ? 'border-border bg-secondary/50'
                          : 'border-border bg-card'
                      } rounded-none transition-all`}
                    >
                      {isComplete ? (
                        <FiCheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                      ) : isActive ? (
                        <FiLoader className="w-5 h-5 text-accent flex-shrink-0 animate-spin" />
                      ) : (
                        <div className="w-5 h-5 border border-border rounded-full flex-shrink-0" />
                      )}
                      <div>
                        <p className="font-sans font-medium text-sm text-foreground">{stage.name}</p>
                        <p className="font-sans text-xs text-muted-foreground">{stage.description}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Results Panel */}
        {displayResult && (
          <div className="space-y-8">
            {/* Post Preview */}
            <Card className="border-border rounded-none shadow-none">
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <CardTitle className="font-serif text-2xl tracking-tight">Your LinkedIn Post</CardTitle>
                    <CardDescription className="font-sans">Ready to publish</CardDescription>
                  </div>
                  <Badge className={`${getScoreColor(displayResult.score)} rounded-none px-4 py-2 text-base font-sans font-bold`}>
                    {displayResult.score}/100
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="p-6 bg-secondary/30 border border-border rounded-none">
                  <div className="prose max-w-none font-sans text-foreground leading-relaxed">
                    {renderMarkdown(displayResult.post)}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-3">
                  <Button
                    onClick={handleCopy}
                    variant="outline"
                    className="border-border rounded-none font-sans"
                  >
                    {copied ? (
                      <>
                        <FiCheckCircle className="w-4 h-4 mr-2" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <FiCopy className="w-4 h-4 mr-2" />
                        Copy Post
                      </>
                    )}
                  </Button>

                  {displayResult.imageUrl && (
                    <Button
                      onClick={handleDownload}
                      variant="outline"
                      className="border-border rounded-none font-sans"
                    >
                      <FiDownload className="w-4 h-4 mr-2" />
                      Download Image
                    </Button>
                  )}

                  <Button
                    onClick={handleRegenerate}
                    variant="outline"
                    className="border-border rounded-none font-sans"
                  >
                    <FiRefreshCw className="w-4 h-4 mr-2" />
                    Regenerate
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Generated Image */}
            {displayResult.imageUrl && (
              <Card className="border-border rounded-none shadow-none">
                <CardHeader>
                  <CardTitle className="font-serif text-xl tracking-tight">Generated Image</CardTitle>
                  <CardDescription className="font-sans">Complementary visual for your post</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="border border-border rounded-none overflow-hidden">
                    <img
                      src={displayResult.imageUrl}
                      alt="Generated LinkedIn post visual"
                      className="w-full h-auto"
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Quality Evaluation */}
            <Card className="border-border rounded-none shadow-none">
              <CardHeader>
                <CardTitle className="font-serif text-xl tracking-tight">Quality Evaluation</CardTitle>
                <CardDescription className="font-sans">AI-powered assessment and recommendations</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-muted/50 border border-border rounded-none">
                  <div className="font-sans text-sm leading-relaxed text-foreground">
                    {renderMarkdown(displayResult.feedback)}
                  </div>
                </div>

                {displayResult.researchSummary && (
                  <>
                    <Separator className="bg-border" />
                    <div>
                      <h4 className="font-serif font-semibold text-base mb-2 tracking-tight">Research Summary</h4>
                      <p className="font-sans text-sm text-muted-foreground leading-relaxed">
                        {displayResult.researchSummary}
                      </p>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Empty State */}
        {!loading && !displayResult && !showSampleData && (
          <Card className="border-border rounded-none shadow-none">
            <CardContent className="py-16 text-center">
              <FiEdit3 className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="font-serif text-xl font-semibold mb-2 tracking-tight">Ready to Create</h3>
              <p className="font-sans text-muted-foreground max-w-md mx-auto">
                Enter a topic or LinkedIn URL above to generate a high-quality, engaging post with AI-powered research and visual content.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Footer - Agent Info */}
        <footer className="mt-12 pt-8 border-t border-border">
          <div className="text-center">
            <p className="font-sans text-xs text-muted-foreground mb-3">Powered by</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Badge variant="outline" className="rounded-none font-sans text-xs border-border">
                Post Forge Coordinator
              </Badge>
              <span className="text-muted-foreground">•</span>
              <Badge variant="outline" className="rounded-none font-sans text-xs border-border">
                7 Specialized AI Agents
              </Badge>
            </div>
            <p className="font-sans text-xs text-muted-foreground mt-4 max-w-2xl mx-auto leading-relaxed">
              Research • Writing • Validation • Fact-Checking • Humanization • Visualization • Quality Evaluation
            </p>
          </div>
        </footer>
      </div>
    </div>
  )
}
