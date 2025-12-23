import { useState, useEffect, type ChangeEvent } from "react"
import "./App.css"
import { supabase } from "../services/supabase"

interface Task {
  id: number
  title: string
  description: string
  image_url: string | null
  video_url: string | null
  created_at: string
}

export default function App() {
  const tableName = import.meta.env.VITE_TABLE_NAME as string
  const storageName = import.meta.env.VITE_STORAGE_NAME as string

  const [tasks, setTasks] = useState<Task[]>([])
  const [newTask, setNewTask] = useState({ title: "", description: "" })
  const [taskImage, setTaskImage] = useState<File | null>(null)
  const [taskVideo, setTaskVideo] = useState<File | null>(null)

  /* -------------------- STORAGE -------------------- */

  const uploadFile = async (file: File): Promise<string | null> => {
    const filePath = `${crypto.randomUUID()}-${file.name}`

    const { error } = await supabase.storage
      .from(storageName)
      .upload(filePath, file)

    if (error) {
      console.error("Upload error:", error.message)
      return null
    }

    const { data } = supabase.storage
      .from(storageName)
      .getPublicUrl(filePath)

    return data.publicUrl
  }

  const handleImage = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) setTaskImage(e.target.files[0])
  }

  const handleVideo = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) setTaskVideo(e.target.files[0])
  }

  /* -------------------- CRUD -------------------- */

  const fetchTasks = async () => {
    const { data, error } = await supabase
      .from(tableName)
      .select("*")
      .order("created_at", { ascending: false })

    if (!error && data) setTasks(data)
  }

  const submitTask = async () => {
    let image_url: string | null = null
    let video_url: string | null = null

    if (taskImage) image_url = await uploadFile(taskImage)
    if (taskVideo) video_url = await uploadFile(taskVideo)

    const { error } = await supabase.from(tableName).insert({
      title: newTask.title,
      description: newTask.description,
      image_url,
      video_url
    })

    if (!error) {
      setNewTask({ title: "", description: "" })
      setTaskImage(null)
      setTaskVideo(null)
      fetchTasks()
    }
  }

  const updateTask = async (id: number, description: string) => {
    await supabase.from(tableName).update({ description }).eq("id", id)
    fetchTasks()
  }

  const deleteTask = async (id: number) => {
    await supabase.from(tableName).delete().eq("id", id)
    fetchTasks()
  }

  /* -------------------- EFFECT -------------------- */

  useEffect(() => {
    fetchTasks()
  }, [])

  /* -------------------- UI -------------------- */

  return (
    <>
      <h1 className="font-bold underline text-blue-500">
        Fabrigas Supabase x React
      </h1>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          submitTask()
        }}
        className="mb-5"
      >
        <input
          className="p-4 m-2"
          placeholder="Title"
          required
          value={newTask.title}
          onChange={(e) =>
            setNewTask((p) => ({ ...p, title: e.target.value }))
          }
        />

        <textarea
          className="p-4 m-2"
          placeholder="Description"
          required
          value={newTask.description}
          onChange={(e) =>
            setNewTask((p) => ({ ...p, description: e.target.value }))
          }
        />

        <input type="file" accept="image/*" onChange={handleImage} />
        <input type="file" accept="video/*" onChange={handleVideo} />

        <button>Add Task</button>
      </form>

      <ul>
        {tasks.map((task) => (
          <li key={task.id} className="m-4">
            <h3 className="text-xl font-bold">{task.title}</h3>
            <p>{task.description}</p>

            {task.image_url && (
              <img src={task.image_url} width="400" alt="" />
            )}

            {task.video_url && (
              <video src={task.video_url} width="400" controls />
            )}

            <textarea
              className="p-2 mt-2"
              placeholder="Edit description"
              onBlur={(e) => updateTask(task.id, e.target.value)}
            />

            <button onClick={() => deleteTask(task.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </>
  )
}
