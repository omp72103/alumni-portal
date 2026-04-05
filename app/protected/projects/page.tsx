"use client"

import type React from "react"

import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useState, useEffect } from "react"

interface Project {
  id: string
  project_name: string
  description: string
  technologies: string
  project_url: string
  github_url: string
  completion_date: string
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState("")
  const [formData, setFormData] = useState({
    project_name: "",
    description: "",
    technologies: "",
    project_url: "",
    github_url: "",
    completion_date: "",
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadProjects()
  }, [])

  const loadProjects = async () => {
    try {
      setLoading(true)
      setError(null)

      const supabase = createClient()

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        setError("Authentication failed")
        return
      }

      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })

      if (error) {
        setError(error.message)
      } else {
        setProjects(data || [])
      }
    } catch {
      setError("Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleAddProject = async () => {
    if (!formData.project_name.trim()) {
      setError("Project name is required")
      return
    }

    try {
      setSaving(true)
      setError(null)

      const supabase = createClient()

      const {
        data: { user },
      } = await supabase.auth.getUser()

      await supabase.from("projects").insert({
        user_id: user?.id,
        ...formData,
      })

      setFormData({
        project_name: "",
        description: "",
        technologies: "",
        project_url: "",
        github_url: "",
        completion_date: "",
      })

      setShowForm(false)
      await loadProjects()
    } catch {
      setError("Failed to add project")
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteProject = async (id: string) => {
    if (!confirm("Are you sure you want to delete this project?")) return

    const supabase = createClient()
    await supabase.from("projects").delete().eq("id", id)
    await loadProjects()
  }

  const filteredProjects = projects.filter((p) =>
    p.project_name.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-50">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-400 border-t-transparent"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 px-6 py-10">

      <div className="max-w-5xl mx-auto">

        {/* HEADER */}
        <div className="mb-10 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-semibold text-gray-800">
              My Projects
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Academic & personal work showcase
            </p>
          </div>

          <Button onClick={() => setShowForm(!showForm)}>
            {showForm ? "Cancel" : "Add Project"}
          </Button>
        </div>

        {/* SEARCH */}
        <div className="relative mb-8">
          <Input
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-12 text-base"
          />
          <span className="absolute left-3 top-3 text-gray-400">🔍</span>
        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-6 p-4 bg-red-100 text-red-600 rounded-md">
            {error}
          </div>
        )}

        {/* FORM */}
        {showForm && (
          <Card className="mb-10">
            <CardHeader>
              <CardTitle>Add New Project</CardTitle>
            </CardHeader>

            <CardContent className="space-y-5">

              <div>
                <Label>Project Name</Label>
                <Input
                  name="project_name"
                  value={formData.project_name}
                  onChange={handleInputChange}
                />
              </div>

              <div>
                <Label>Description</Label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  className="w-full border rounded-md p-3 text-sm min-h-[100px]"
                />
              </div>

              <div>
                <Label>Technologies</Label>
                <Input
                  name="technologies"
                  value={formData.technologies}
                  onChange={handleInputChange}
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <Input name="project_url" placeholder="Project URL" value={formData.project_url} onChange={handleInputChange} />
                <Input name="github_url" placeholder="GitHub URL" value={formData.github_url} onChange={handleInputChange} />
              </div>

              <Input type="date" name="completion_date" value={formData.completion_date} onChange={handleInputChange} />

              <Button onClick={handleAddProject} disabled={saving}>
                {saving ? "Saving..." : "Save Project"}
              </Button>

            </CardContent>
          </Card>
        )}

        {/* LARGE PROJECT CARDS */}
        <div className="flex flex-col gap-8">

          {filteredProjects.length === 0 ? (
            <div className="text-center py-16 bg-white border rounded-lg text-gray-500">
              No projects found
            </div>
          ) : (
            filteredProjects.map((project) => (
              <Card
                key={project.id}
                className="w-full min-h-[320px] p-6 border rounded-xl shadow-sm hover:shadow-md transition"
              >
                <CardHeader className="pb-3">
                  <CardTitle className="text-2xl font-semibold text-gray-800">
                    {project.project_name}
                  </CardTitle>

                  <CardDescription className="text-base text-gray-600 mt-2">
                    {project.description}
                  </CardDescription>
                </CardHeader>

                <CardContent className="flex flex-col gap-5">

                  {/* TECHNOLOGIES */}
                  <div className="flex flex-wrap gap-2">
                    {project.technologies?.split(",").map((tech, i) => (
                      <span
                        key={i}
                        className="text-sm border px-3 py-1 rounded-md bg-gray-100"
                      >
                        {tech.trim()}
                      </span>
                    ))}
                  </div>

                  {/* DATE */}
                  <div className="text-sm text-gray-500">
                    Completed: {project.completion_date || "N/A"}
                  </div>

                  {/* BUTTONS */}
                  <div className="flex gap-4 mt-4">

                    {project.project_url && (
                      <a href={project.project_url} target="_blank">
                        <Button>View Project</Button>
                      </a>
                    )}

                    {project.github_url && (
                      <a href={project.github_url} target="_blank">
                        <Button variant="outline">View Code</Button>
                      </a>
                    )}

                    <Button
                      variant="destructive"
                      onClick={() => handleDeleteProject(project.id)}
                    >
                      Delete
                    </Button>

                  </div>

                </CardContent>
              </Card>
            ))
          )}

        </div>

      </div>
    </div>
  )
}
