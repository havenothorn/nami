---
id: point-cloud-webgl-gpu
language: en
title: "Large-Scale Point Cloud Data on the Web: WebGL, GPU, and Computer Graphics Techniques"
excerpt: "What point clouds are, how LiDAR captures them, and how large point cloud data is rendered on the web — from WebGL and the GPU to the LoD, octree, and culling techniques used by Potree."
category: Engineering
tags:
  - Point Cloud
  - WebGL
  - GPU
  - LiDAR
  - Potree
  - Computer Graphics
date: "2024-11-10"
readTime: "7 min read"
imageUrl: ""
ogImage: "/images/posts/point-cloud-webgl-gpu/01-point-cloud-visualization.png"
author:
  name: "Nami"
  avatarUrl: ""
  role: "Author"
engagementScore: "0%"
recommendedPostIds:
  - websocket-sse-polling
---

> **Note:** This post was originally published in Korean on 2024-11-10 and has been rewritten to support both English and Korean. Original post (Korean only): [https://nami-socket.tistory.com/53](https://nami-socket.tistory.com/53)

That games, VR, and AR — every 3D environment — are all made up of point clouds. I didn't actually know that in any detail. Recently I worked on a project dealing with large-scale Point Cloud Data, and since my basic knowledge had been nonexistent, I wanted to study the topic. How can massive amounts of data be optimized and displayed on the web? What did the services that handle this consider? And among it all, I want to look into the Potree library, which displays point clouds on the web, along with octree, LoD, and culling techniques.

---

## What is the Point Cloud Data?

![A point cloud landscape showing a road and trees as colored points](/images/posts/point-cloud-webgl-gpu/01-point-cloud-visualization.png)

*Source: [Inertial Labs](https://resources.inertiallabs.com/resources/tag/lidar)*

A point cloud is a set of points representing a 3D shape or object. Each point has a position expressed as (X, Y, Z) Cartesian coordinates (a three-dimensional Cartesian coordinate system, coordinate space). Besides position, a point can also carry data such as RGB color, normals (which represent the direction of a surface in 3D graphics), and timestamps.

### How the data is collected

![How LiDAR calculates distance from the time light takes to bounce back from an object](/images/posts/point-cloud-webgl-gpu/02-lidar-point-cloud.png)

*Source: [23min.tistory.com/8](https://23min.tistory.com/8)*

Point clouds are generally produced by a **3D Scanner** or **Photogrammetry Software**, which generate data by measuring many points on the outer surface of surrounding objects. The main method is LiDAR, which works much like radar in that the device emits light that reflects off objects. The time it takes for the light to return to the device is combined with the speed of light to calculate distance. A LiDAR device contains a laser with a fixed vertical angle that rotates horizontally. Because the device internally knows the laser's vertical angle and the azimuth, it provides the position of each point on an object as 3D spherical coordinates. The laser inside generates thousands of points per second.

### Where is it actually used? 🤔

![A point cloud labeling tool interface](/images/posts/point-cloud-webgl-gpu/03-point-cloud-labeling.png)

*Source: [Superb AI](https://blog-ko.superb-ai.com/new-release-point-cloud-labeling-tool/)*

It is mainly used to represent 3D media, and can be applied across many industries including VR (Virtual Reality), AR (Augmented Reality), MR (Mixed Reality), and autonomous driving services.

- **Architecture and civil engineering** Structures such as buildings, bridges, and tunnels are scanned and used as data for design and maintenance. Services: Autodesk Recap, Bentley ContextCapture
- **Geographic Information Systems (GIS) and urban planning** Used to build city models by accurately modeling buildings, roads, and terrain. Services: Esri ArcGIS, Cesium
- **Autonomous driving and robotics** Point clouds are used to recognize representations and objects such as cars, road signs, and lane markings and to analyze the road environment in real time. This enables decisions such as obstacle avoidance. Services: Waymo, Tesla Autopilot, SLAM (Simultaneous Localization and Mapping) Solutions
- **Cultural heritage preservation and archaeology** Historic sites and cultural properties are recorded as high-resolution point clouds for precise restoration. Services: CyArk, Reality Capture
- **Virtual Reality (VR) and Augmented Reality (AR)** Services: Matterport, Micro
- Scanning parts, precision measurement, and quality inspection in industrial manufacturing
- Medical imaging and biological modeling, and more…

### Point Cloud Data Timeline

What happened on the way to being used across so many fields?

| Era | Major developments and characteristics | Examples of technology/application |
| --- | --- | --- |
| **1960s ~ 70s** | The beginning of 3D scanning, aerial photogrammetry, and radar-based low-density 3D data acquisition | Aerial surveying, simple terrain data collection |
| **1980s ~ 90s** | Advances in 3D laser scanning and LiDAR, the start of high-density point cloud data collection | Terrain surveying, archaeology, architecture, infrastructure projects |
| **2000s ~ 10s** | Hardware/software advances, high-precision point cloud data collection, use in autonomous driving and AR/VR | Autonomous driving, environmental analysis, Potree, PCL (Point Cloud Library) |
| **Recent** | Growing need for efficient processing and management of large-scale point cloud data | LiDAR, drone capture data |

### Format & Point Cloud Library(PCL)

There are hundreds of file formats for 3D modeling. (Genuinely hundreds)

.asc, .obj, .stl, .fbx, .gltf/.glb, .ply, .3ds/.max, .las … etc ⇒ Because each file format is optimized for a particular use and software environment.

No company or organization that works with Point Clouds does it 100% with its own technology. They use open-source libraries for processing Point Clouds.

⇒ Probably because it requires enormously complex computation, and building it in-house is a big time and cost problem.

These include PCL (Point Cloud Library), Potree, and PDAL (Point Data Abstraction Library).

### How is it displayed on the web?

For libraries that provide viewing of large point clouds on the web, the only option is WebGL.

As an aside, I found a Turkish developer's post who had tried a really wide variety of libraries to display large point clouds on the web. All the different attempts felt so relatable to me lately that I wanted to share it 😂

[Visualizing Point Cloud & 3D Data On Web](https://ibrahimsaricicek.medium.com/visualizing-point-cloud-3d-data-on-web-8f9792385e68)

### WebGL

WebGL (Web Graphics Library) is a JavaScript API that can render interactive 2D and 3D graphics in all compatible web browsers without plugins. Integrated with web standards, it lets you use GPU acceleration for physics calculations, image processing, and effects on an HTML canvas. A WebGL element can be used alongside other HTML elements and composited with other parts of the page or the background.

A WebGL program consists of control code written in JS and shader code written in the OpenGL ES Shading Language. That code is passed to the WebGL API from JS and runs on the GPU.

**What is a shader?** A small program that calculates and represents graphics elements such as light, color, and shadow in 3D Graphics. It runs on the GPU and plays an important role in determining how objects look in games, animations, simulations, and more.

### GPU and CPU

I'll skip the explanation below.. no, but for a clearer understanding I'm adding AWS's analogy.

> A CPU is like a chef in a large restaurant who has to flip hundreds of hamburgers. The chef could do it all personally, but that wouldn't be efficient in time. While the chef completes this simple but time-consuming task, all kitchen operations could stall or slow down. To prevent that, the chef can hand the work to kitchen assistants who flip several hamburgers at once. A GPU is like ten kitchen assistants with ten hands that can flip 100 hamburgers within 10 seconds.

🎬 [YouTube video](https://www.youtube.com/watch?v=-P28LKWTzrI)

### Algorithmic techniques used in Computer Graphics

I came across many of these techniques in the Potree library.

### LoD Level of Detail

A technique for controlling the level of detail of an object

![LoD representations that simplify in stages with distance from the object](/images/posts/point-cloud-webgl-gpu/04-level-of-detail-lod.png)

*Source: [OSM Buildings: Level of Detail](https://osmbuildings.org/blog/2018-02-28_level_of_detail/)*

LoD represents the complexity of a 3D model in Computer Graphics, and generally means reducing a model's detail when an object is far away or less important. It can improve rendering efficiency by reducing the load on the graphics pipeline, especially vertex transformation. For objects that are far away or moving fast, you reduce the detail.

The algorithm's origin goes back to a 1976 paper by James H. Clark. The paper proposed an approach that structures the rendering environment to enable faster transformation and clipping work. That idea evolved into today's LoD management, where detail is adjusted according to the proportion of the field of view an object occupies.

### Octree

![An octree structure dividing 3D space into eight parts](/images/posts/point-cloud-webgl-gpu/05-octree-structure.png)

*Source: [Wikipedia: Octree](https://en.wikipedia.org/wiki/Octree)*

An octree. A data structure that efficiently partitions three-dimensional space. It divides space into 8 subspaces and, when needed, recursively divides them further. It is the 3D counterpart to the quadtree used in 2D. It is often used in 3D graphics and 3D game engines.

It lets you store large-scale 3D data efficiently and search it quickly. It is used for Point Clouds, collision detection, distance-based searches, and more.

### Culling

An optimization technique that removes objects or data you don't need by not rendering what isn't visible on screen

There are Frustum Culling, Occlusion Culling, and more.

- Frustum Culling: a culling technique that filters within the space View called the frustum
- Occlusion Culling: a technique that doesn't draw what is hidden from the camera

There were many other kinds of culling as well; if you're curious, the Unity video below is a good reference.

🎬 [Unity Korea: Understanding Cameras and Culling Completely](https://www.youtube.com/watch?v=O0qliGO7Oes)

Personally, I'm very interested because I think it will be used even more in autonomous driving and robotics. I came to it through a project, but my desire to keep learning computer graphics professionally has grown.

Studying at the code level is good too, but this was my first time studying the knowledge of a domain itself and posting it on the blog, so it feels unfamiliar. I want to keep doing both as I grow.

### References

- [Wikipedia: Point cloud](https://en.wikipedia.org/wiki/Point_cloud)
- [TestWorks: 3D AI data, point cloud](https://blog.testworks.co.kr/3d-ai-data-point-cloud/)
- [OXTS: What is a pointcloud?](https://www.oxts.com/ko/what-is-a-pointcloud/)
- [23min.tistory.com/8](https://23min.tistory.com/8)
- [daddynkidsmakers: Potree](https://daddynkidsmakers.blogspot.com/2019/09/potree.html)
- [Wikipedia: WebGL](https://en.wikipedia.org/wiki/WebGL)
- [AWS: The difference between GPUs and CPUs](https://aws.amazon.com/ko/compare/the-difference-between-gpus-cpus/)
- [Wikipedia: Level of detail (computer graphics)](https://en.wikipedia.org/wiki/Level_of_detail_(computer_graphics))
- [Wikipedia: Culling](https://en.wikipedia.org/wiki/Culling)
