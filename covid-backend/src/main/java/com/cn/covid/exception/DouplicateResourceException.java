package com.cn.covid.exception;

public class DouplicateResourceException extends RuntimeException{
    public  DouplicateResourceException(String msg){
        super(msg);
    }
}
