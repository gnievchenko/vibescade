import React from "react";
import { Link } from "react-router-dom";

export const NotFoundPanel: React.FC<{
  title: string;
  message: string;
  backTo: string;
  backLabel: string;
}> = ({ title, message, backTo, backLabel }) => (
  <div className="px-5 py-14">
    <div className="panel mx-auto max-w-xl p-10 text-center">
      <h1 className="heading text-4xl text-sun">{title}</h1>
      <p className="mt-3 text-[17px] text-lilac">{message}</p>
      <Link to={backTo} className="btn btn-hot mt-7">
        {backLabel}
      </Link>
    </div>
  </div>
);
