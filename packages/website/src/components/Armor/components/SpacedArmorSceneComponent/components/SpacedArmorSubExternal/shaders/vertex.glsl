precision mediump float;

#include <batching_pars_vertex>
#include <clipping_planes_pars_vertex>

void main() {
  #include <batching_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  #include <clipping_planes_vertex>
}