import CreateArticle from "@/components/admin/Blogs/AddBlog/CreatePost";
import React from "react";

const EditPost = async ({ params }) => {
  const { id } = await params;

  return (
    <>
      <CreateArticle mode="edit" postId={id} />
    </>
  );
};

export default EditPost;
